/* arjun-sivasankar.github.io: progressive enhancement only; the page is complete
   without it. Flags: ?noscrolltl forces the scroll fallback, ?perf fills window.__motion. */
(function () {
	'use strict';

	var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var MARK = 0.58; /* the one line (share of the viewport height) every scroll effect meets */

	/* diagrams keep running under reduced motion (Pause covers WCAG 2.2.2); true starts them paused */
	var REDUCED_STARTS_PAUSED = false;

	var nativeScroll = !/[?&]noscrolltl\b/.test(location.search) && window.CSS && CSS.supports &&
		CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 1px');
	if (nativeScroll) { document.documentElement.className += ' scroll-native'; }

	var perf = /[?&]perf\b/.test(location.search);
	if (perf) { window.__motion = {}; }
	function measure(name, t0) {
		var m = window.__motion[name] || (window.__motion[name] = { n: 0, sum: 0, max: 0 });
		var d = performance.now() - t0;
		m.n++; m.sum += d; if (d > m.max) { m.max = d; }
	}

	function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
	function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
	function hasIO() { return 'IntersectionObserver' in window; }

	/* every loop re-checks whether it may run when the tab, a dialog or the viewport changes */
	var syncs = [];
	function syncAll() { syncs.forEach(function (fn) { fn(); }); }
	document.addEventListener('visibilitychange', syncAll);
	window.__syncs = syncs; /* showcase.js adds its own loops */

	function debounce(fn, ms) {
		var timer = 0;
		return function () { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };
	}

	function play(video) {
		if (!video || video.ended) { return; }
		var attempt = video.play();
		if (attempt && attempt.catch) { attempt.catch(function () {}); }
	}

	function forceMuted(video) {
		video.muted = true;
		video.defaultMuted = true;
		video.setAttribute('muted', '');
		video.playsInline = true;
		video.setAttribute('playsinline', '');
	}

	/* ------------------------------------------------------------ hero reel */

	var hero = document.querySelector('.hero');
	var reel = document.getElementById('reel');
	var heroReady = false;
	var perimeter = null;

	/* The portrait is short, muted and plays once, so it also plays under reduced
	   motion (decided in 42c37c4; do not gate it). Only the full-screen intro steps back. */
	function startHero(fromTop) {
		schedulePerimeter();
		if (!reel) { return; }
		heroReady = true;
		if (fromTop) { reel.currentTime = 0; }
		play(reel);

		/* some browsers refuse the first play(): nudge, then offer a button */
		[600, 1600, 3000].forEach(function (delay) {
			window.setTimeout(function () {
				if (!reel.paused || reel.ended) { return; }
				play(reel);
				if (delay === 3000 && reel.paused && !document.querySelector('.reel-play-btn')) {
					var button = document.createElement('button');
					button.type = 'button';
					button.className = 'reel-play-btn';
					button.textContent = 'Play portrait';
					button.addEventListener('click', function () {
						play(reel);
						button.remove();
					});
					reel.parentNode.appendChild(button);
				}
			}, delay);
		});
	}

	if (reel) {
		forceMuted(reel);
		var fail = function () { if (hero) { hero.classList.add('no-video'); } };
		reel.addEventListener('error', fail);
		var source = reel.querySelector('source');
		if (source) { source.addEventListener('error', fail); }

		if (hasIO()) {
			new IntersectionObserver(function (entries) {
				if (!heroReady) { return; }
				if (entries[0].isIntersecting) { play(reel); } else { reel.pause(); }
			}, { threshold: 0.2 }).observe(reel);
		}

		document.addEventListener('visibilitychange', function () {
			if (!heroReady) { return; }
			if (document.hidden) { reel.pause(); } else { play(reel); }
		});
	}

	/* ------------------------------------------------------------ the hero boundary
	   Amber particles (data) stay inside a rounded box round the headline and portrait;
	   slate ones stay outside. Starts after the reel, settles still after about 8 s. */

	var RADIUS = 28;

	function heroBox() {
		var copy = hero.querySelector('.hero-copy');
		var media = hero.querySelector('.hero-media');
		var shell = hero.querySelector('.shell');
		var a = copy.getBoundingClientRect();
		var m = media ? media.getBoundingClientRect() : a;
		var pad = Math.min(24, parseFloat(getComputedStyle(shell).paddingLeft) / 2);
		return {
			l: Math.min(a.left, m.left) - pad, t: Math.min(a.top, m.top) - pad,
			r: Math.max(a.right, m.right) + pad, b: Math.max(a.bottom, m.bottom) + pad,
			copy: a
		};
	}

	var perimeterQueued = false;
	function schedulePerimeter() {
		if (perimeterQueued || !hero) { return; }
		perimeterQueued = true;
		var go = function () {
			if (perimeter) { return; }
			var idle = window.requestIdleCallback || function (fn) { return window.setTimeout(fn, 200); };
			idle(function () { if (!perimeter) { perimeter = setupPerimeter(); } }, { timeout: 1500 });
		};
		if (reduced || !reel) { go(); return; }
		reel.addEventListener('ended', go);
		reel.addEventListener('error', go);
		window.setTimeout(go, 12000);
	}

	function setupPerimeter() {
		var canvas = document.createElement('canvas');
		canvas.className = 'hero-field';
		canvas.setAttribute('aria-hidden', 'true');
		var ctx = canvas.getContext('2d');
		if (!ctx) { return null; }
		hero.insertBefore(canvas, hero.firstChild);

		var TAU = Math.PI * 2, EDGE = 28, PUSH = 40, FLOW = 40;
		var w = 0, h = 0, dpr = 1, B = null, C = null, cx = 0, cy = 0, hx = 0, hy = 0;
		var nIn = 0, n = 0, X = null, Y = null;
		var t = 0, glow = 0, cursor = null, onScreen = true, running = false, frame = 0, last = 0;
		var LIFE = 8, life = 0, settled = false;
		var nv = [0, 0];

		function sdf(x, y) {
			var qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy;
			var ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0;
			return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - RADIUS;
		}

		/* outward normal of the rounded rectangle at (x, y) */
		function normal(x, y) {
			var sx = x < cx ? -1 : 1, sy = y < cy ? -1 : 1;
			var qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy;
			if (qx > 0 && qy > 0) { var l = Math.sqrt(qx * qx + qy * qy); nv[0] = sx * qx / l; nv[1] = sy * qy / l; }
			else if (qx > qy) { nv[0] = sx; nv[1] = 0; }
			else { nv[0] = 0; nv[1] = sy; }
		}

		function seed(i, inside) {
			for (var k = 0; k < 60; k++) {
				var x = inside ? B.l + Math.random() * (B.r - B.l) : Math.random() * w;
				var y = inside ? B.t + Math.random() * (B.b - B.t) : Math.random() * h;
				var d = sdf(x, y);
				if (inside ? d < -6 : d > 6) { X[i] = x; Y[i] = y; return; }
			}
			X[i] = inside ? cx : 2; Y[i] = inside ? cy : 2;
		}

		function layout() {
			var host = hero.getBoundingClientRect();
			var box = heroBox();
			w = host.width; h = host.height;
			dpr = Math.min(1.5, window.devicePixelRatio || 1);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			B = { l: box.l - host.left, t: box.t - host.top, r: box.r - host.left, b: box.b - host.top };
			C = { l: box.copy.left - host.left, t: box.copy.top - host.top, r: box.copy.right - host.left, b: box.copy.bottom - host.top };
			cx = (B.l + B.r) / 2; cy = (B.t + B.b) / 2;
			hx = (B.r - B.l) / 2 - RADIUS; hy = (B.b - B.t) / 2 - RADIUS;
			var wide = window.innerWidth >= 900;
			nIn = wide ? 46 : 24;
			n = nIn + (wide ? 110 : 50);
			X = new Float32Array(n); Y = new Float32Array(n);
			for (var i = 0; i < n; i++) { seed(i, i < nIn); }
		}

		function step(dt) {
			t += dt;
			for (var i = 0; i < n; i++) {
				var x = X[i], y = Y[i], inside = i < nIn;
				/* curl of a stream function: divergence-free, so the dots never bunch */
				var a = 0.004 * x + 0.11 * t, b = 0.005 * y - 0.07 * t;
				var c = 0.18 * Math.cos(0.002 * (x + y) + 0.05 * t);
				var vx = (-0.3 * Math.sin(a) * Math.sin(b) + c) * FLOW;
				var vy = -(0.24 * Math.cos(a) * Math.cos(b) + c) * FLOW;
				var d = sdf(x, y), wgt, vn;
				normal(x, y);
				if (inside && d > -EDGE) {
					wgt = 1 + d / EDGE; wgt *= wgt;
					vn = vx * nv[0] + vy * nv[1];
					if (vn > 0) { vx -= nv[0] * vn * wgt; vy -= nv[1] * vn * wgt; }
					vx -= nv[0] * wgt * PUSH; vy -= nv[1] * wgt * PUSH;
				} else if (!inside && d < EDGE) {
					wgt = 1 - d / EDGE; wgt *= wgt;
					vn = vx * nv[0] + vy * nv[1];
					if (vn < 0) { vx -= nv[0] * vn * wgt; vy -= nv[1] * vn * wgt; }
					vx += nv[0] * wgt * PUSH; vy += nv[1] * wgt * PUSH;
				}
				if (cursor) {
					var ox = x - cursor.x, oy = y - cursor.y, dd = ox * ox + oy * oy;
					if (dd < 8100 && dd > 1) {
						var l = Math.sqrt(dd), k = 1 - l / 90;
						k = k * k * 120;
						vx += (ox / l * 0.6 - oy / l) * k;
						vy += (oy / l * 0.6 + ox / l) * k;
					}
				}
				x += vx * dt; y += vy * dt;
				if (!inside) {
					if (x < 0) { x += w; } else if (x > w) { x -= w; }
					if (y < 0) { y += h; } else if (y > h) { y -= h; }
				}
				/* the guarantee: amber can never reach the line, slate can never cross it */
				d = sdf(x, y);
				if (inside && d > -1.5) { normal(x, y); x -= nv[0] * (d + 1.5); y -= nv[1] * (d + 1.5); }
				else if (!inside && d < 1.5) { normal(x, y); x += nv[0] * (1.5 - d); y += nv[1] * (1.5 - d); }
				X[i] = x; Y[i] = y;
			}
		}

		/* dots over the copy at 35% so nothing competes with the text */
		function dots(from, to, colour, size, round) {
			var clear = new Path2D(), faint = new Path2D();
			for (var i = from; i < to; i++) {
				var x = X[i], y = Y[i];
				var p = x > C.l && x < C.r && y > C.t && y < C.b ? faint : clear;
				if (round) { p.moveTo(x + size, y); p.arc(x, y, size, 0, TAU); }
				else { p.rect(x - size, y - size, size * 2, size * 2); }
			}
			ctx.fillStyle = colour;
			ctx.fill(clear);
			ctx.globalAlpha = 0.35;
			ctx.fill(faint);
			ctx.globalAlpha = 1;
		}

		function draw() {
			ctx.clearRect(0, 0, w, h);
			ctx.beginPath();
			if (ctx.roundRect) { ctx.roundRect(B.l, B.t, B.r - B.l, B.b - B.t, RADIUS); }
			else { ctx.rect(B.l, B.t, B.r - B.l, B.b - B.t); }
			ctx.setLineDash([6, 8]);
			ctx.lineWidth = 1;
			ctx.strokeStyle = 'rgba(244,242,237,' + (0.16 + 0.4 * glow).toFixed(3) + ')';
			ctx.stroke();
			ctx.setLineDash([]);
			dots(nIn, n, 'rgba(120,140,144,.35)', 1.2, false);
			dots(0, nIn, 'rgba(231,155,60,.75)', 1.8, true);
			/* the port the request thread leaves from */
			ctx.beginPath();
			ctx.arc(B.l, B.b - RADIUS, 3, 0, TAU);
			ctx.fillStyle = '#0a0908';
			ctx.fill();
			ctx.strokeStyle = 'rgba(244,242,237,.7)';
			ctx.lineWidth = 1.2;
			ctx.stroke();
		}

		function tick(now) {
			var t0 = perf ? performance.now() : 0;
			var dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			if (!settled) {
				life += dt;
				/* ease the flow to a stop over the last two seconds */
				step(dt * clamp((LIFE - life) / 2));
				if (life >= LIFE) { settled = true; cursor = null; }
			}
			if (glow > 0) { glow = Math.max(0, glow - dt / 1.2); }
			draw();
			if (settled && glow === 0) { running = false; return; }
			if (perf) {
				measure('perimeter', t0);
			}
			frame = window.requestAnimationFrame(tick);
		}

		function sync() {
			var run = !reduced && (!settled || glow > 0) && onScreen && !document.hidden && !document.querySelector('dialog[open]');
			if (run && !running) { running = true; last = performance.now(); frame = window.requestAnimationFrame(tick); }
			else if (!run && running) { running = false; window.cancelAnimationFrame(frame); }
		}

		function still() {
			for (var s = 0; s < 120; s++) { step(1 / 30); }
			draw();
		}

		layout();
		if (reduced) {
			still();
		} else {
			hero.addEventListener('pointermove', function (event) {
				if (event.pointerType !== 'mouse' || settled) { return; }
				var r = hero.getBoundingClientRect();
				cursor = { x: event.clientX - r.left, y: event.clientY - r.top };
			});
			hero.addEventListener('pointerleave', function () { cursor = null; });
			var em = hero.querySelector('h1 em');
			var lift = function () { glow = 1; sync(); };
			if (em) { em.addEventListener('mouseenter', lift); }
			var actions = hero.querySelector('.hero-actions');
			if (actions) { actions.addEventListener('focusin', lift); }
			draw();
		}

		if (hasIO()) {
			new IntersectionObserver(function (entries) {
				onScreen = entries[0].isIntersecting;
				sync();
			}, { threshold: 0 }).observe(hero);
		}
		if ('ResizeObserver' in window) {
			var first = true;
			new ResizeObserver(debounce(function () {
				if (first) { first = false; return; }
				layout();
				if (reduced) { still(); } else { draw(); }
			}, 150)).observe(hero);
		}
		syncs.push(sync);
		sync();
		return { sync: sync };
	}

	/* ------------------------------------------------------------ intro */

	var intro = document.getElementById('intro');
	var introVideo = document.getElementById('intro-reel');
	var skip = document.getElementById('intro-skip');
	var seen = false;

	try { seen = window.sessionStorage.getItem('intro-seen') === '1'; } catch (error) { seen = false; }

	if (!intro || !introVideo || seen || reduced) {
		if (intro) { intro.hidden = true; }
		startHero(false);
	} else {
		var regions = [document.querySelector('.skip'), document.querySelector('header.nav'), document.querySelector('main'), document.querySelector('footer')];
		var lock = function (on) {
			regions.forEach(function (region) {
				if (!region) { return; }
				if (on) { region.setAttribute('inert', ''); region.setAttribute('aria-hidden', 'true'); }
				else { region.removeAttribute('inert'); region.removeAttribute('aria-hidden'); }
			});
		};
		var done = false;
		var dismiss = function () {
			if (done) { return; }
			done = true;
			try { window.sessionStorage.setItem('intro-seen', '1'); } catch (error) {}
			intro.classList.add('is-out');
			document.body.classList.remove('intro-running');
			introVideo.pause();
			lock(false);
			window.setTimeout(function () { intro.hidden = true; layoutThread(); }, 850);
			startHero(true);
		};

		intro.hidden = false;
		document.body.classList.add('intro-running');
		lock(true);
		forceMuted(introVideo);

		introVideo.addEventListener('ended', dismiss);
		introVideo.addEventListener('error', dismiss);
		if (skip) {
			skip.addEventListener('click', dismiss);
			skip.focus();
		}
		document.addEventListener('keydown', function (event) {
			if (event.key === 'Escape') { dismiss(); }
		});

		var attempt = introVideo.play();
		if (attempt && attempt.catch) { attempt.catch(dismiss); }
	}

	/* ------------------------------------------------------------ system diagrams */

	var SVGNS = 'http://www.w3.org/2000/svg';

	function closestLength(path, x, y) {
		var total = path.getTotalLength();
		var best = 0;
		var bestDist = Infinity;
		for (var s = 0; s <= total; s += 2) {
			var p = path.getPointAtLength(s);
			var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
			if (d < bestDist) { bestDist = d; best = s; }
		}
		return best;
	}

	/* Below 600 px each diagram swaps to the narrower layout in its data-m attributes so
	   every label stays 12 px or more: svg viewBox, path d, text "x,y[,anchor]",
	   rect "x,y,w,h", node or tool group "x,y" of its box, other groups "dx,dy". */
	var phone = window.matchMedia('(max-width: 599px)');

	function relayout(figure, on) {
		var svg = figure.querySelector('svg');
		figure.classList.toggle('is-phone', on);
		[svg].concat(all('[data-m]', svg)).forEach(function (el) {
			var m = el.getAttribute('data-m');
			if (!m) { return; }
			var tag = el.tagName.toLowerCase(), v = m.split(','), box = el.querySelector('rect'), label = el.querySelector('text');
			if (!el._d) {
				el._d = {
					vb: el.getAttribute('viewBox'), d: el.getAttribute('d'), tr: el.getAttribute('transform'),
					x: el.getAttribute('x'), y: el.getAttribute('y'), w: el.getAttribute('width'), h: el.getAttribute('height'),
					rx: box && +box.getAttribute('x'), ry: box && +box.getAttribute('y'),
					tx: label && +label.getAttribute('x'), ty: label && +label.getAttribute('y')
				};
			}
			var d = el._d;
			if (tag === 'svg') { el.setAttribute('viewBox', on ? m : d.vb); }
			else if (tag === 'path') { el.setAttribute('d', on ? m : d.d); }
			else if (tag === 'text') {
				el.setAttribute('x', on ? v[0] : d.x); el.setAttribute('y', on ? v[1] : d.y);
				el.style.textAnchor = on && v[2] ? v[2] : '';
			} else if (tag === 'rect') {
				el.setAttribute('x', on ? v[0] : d.x); el.setAttribute('y', on ? v[1] : d.y);
				el.setAttribute('width', on ? v[2] : d.w); el.setAttribute('height', on ? v[3] : d.h);
			} else if (box && label) {
				var x = on ? +v[0] : d.rx, y = on ? +v[1] : d.ry;
				box.setAttribute('x', x); box.setAttribute('y', y);
				label.setAttribute('x', x + d.tx - d.rx); label.setAttribute('y', y + d.ty - d.ry);
			} else if (on) { el.setAttribute('transform', 'translate(' + v[0] + ' ' + v[1] + ')'); }
			else if (d.tr) { el.setAttribute('transform', d.tr); }
			else { el.removeAttribute('transform'); }
		});
	}

	/* A lane is one packet on one path with its own position, so it can slow down, wait,
	   pause or take a detour alone. A lane that is `off` is neither moved, lit nor stepped
	   through. Hooks: onMove, onLap, onRelease, onReset. */
	function setupDiagram(figure) {
		var svg = figure.querySelector('svg');
		var say = figure.querySelector('.sys-say');
		var controls = figure.querySelector('.sys-controls');
		var paths = all('.sys-path:not(.sys-path--alt)', svg);
		var glows = all('.packet-glow', svg);
		var lanes = [];
		var stops = [];

		/* packets travel behind the nodes, so they read as entering each stage */
		var firstNode = svg.querySelector('.node');
		if (firstNode) {
			all('.packet-glow, .packet', svg).forEach(function (dot) { svg.insertBefore(dot, firstNode); });
		}

		all('.packet', svg).forEach(function (packet) {
			var index = Number(packet.getAttribute('data-path')) || 0;
			var path = paths[index];
			if (!path) { return; }
			var glow = null;
			glows.forEach(function (g) { if (Number(g.getAttribute('data-path')) === index) { glow = g; } });
			var duration = (Number(packet.getAttribute('data-dur')) || 6) * 1000;
			lanes.push({
				path: path, main: path, packet: packet, glow: glow,
				nodes: all('.node[data-path="' + index + '"]', svg).map(function (node) { return { el: node, at: 0 }; }),
				total: 0, mainTotal: 0, duration: duration, mainDuration: duration,
				pos: 0, slow: null, held: 0, current: null
			});
		});

		var onScreen = false;
		var userPaused = reduced && REDUCED_STARTS_PAUSED;
		var running = false;
		var frame = 0;
		var last = 0;
		var stepAt = -1;
		var quietTimer = 0;
		var locked = false;

		/* a caption the reader asked for stays until their next action */
		function setSay(text, force) { if (say && text && (force || !locked)) { say.textContent = text; } }

		/* a caption the reader caused is read out once; the looping captions stay silent */
		function announce(text, lock) {
			if (!say) { return; }
			window.clearTimeout(quietTimer);
			say.setAttribute('aria-live', 'polite');
			setSay(text, true);
			locked = !!lock;
			if (!userPaused) {
				quietTimer = window.setTimeout(function () { if (!userPaused) { say.setAttribute('aria-live', 'off'); } }, 1500);
			}
		}

		function light(lane, node) {
			if (node === lane.current) { return; }
			if (lane.current) { lane.current.el.classList.remove('on'); }
			if (node) { node.el.classList.add('on'); if (!lane.quiet) { setSay(node.el.getAttribute('data-say')); } }
			lane.current = node;
		}

		function wait(lane, on) {
			lane.packet.classList.toggle('is-waiting', on);
			if (lane.glow) { lane.glow.classList.toggle('is-waiting', on); }
		}

		function render(lane) {
			var point = lane.path.getPointAtLength(Math.min(lane.pos, lane.total));
			lane.packet.setAttribute('cx', point.x);
			lane.packet.setAttribute('cy', point.y);
			if (lane.glow) {
				lane.glow.setAttribute('cx', point.x);
				lane.glow.setAttribute('cy', point.y);
			}
			if (lane.path !== lane.main) { return; }
			var active = null;
			lane.nodes.forEach(function (node) { if (lane.pos + 4 >= node.at) { active = node; } });
			light(lane, active);
		}

		/* chevrons halfway between stages, so the direction reads without any motion */
		function arrows() {
			all('.sys-arrow', svg).forEach(function (arrow) { arrow.parentNode.removeChild(arrow); });
			var before = svg.querySelector('.packet-glow, .packet');
			lanes.forEach(function (lane) {
				if (lane.off) { return; }
				var path = lane.main, total = lane.mainTotal;
				var marks = [0].concat(lane.nodes.map(function (node) { return node.at; }), [total]);
				for (var i = 0; i < marks.length - 1; i++) {
					if (marks[i + 1] - marks[i] < 70) { continue; }
					var s = (marks[i] + marks[i + 1]) / 2;
					var p = path.getPointAtLength(s), a = path.getPointAtLength(s - 1), b = path.getPointAtLength(s + 1);
					var arrow = document.createElementNS(SVGNS, 'path');
					arrow.setAttribute('class', 'sys-arrow');
					arrow.setAttribute('d', 'M-3.5,-4 L1.5,0 L-3.5,4');
					arrow.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' +
						(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(0) + ')');
					svg.insertBefore(arrow, before);
				}
			});
		}

		/* where each stage sits along its path; run again after a layout change */
		function layoutLanes() {
			lanes.forEach(function (lane) {
				if (lane.onReset) { lane.onReset(lane); }
				var share = lane.total ? lane.pos / lane.total : 0;
				lane.total = lane.mainTotal = lane.main.getTotalLength();
				/* an open path ends on its last stage: the packet rests there a moment */
				lane.dwell = /z\s*$/i.test(lane.main.getAttribute('d')) ? 0 : lane.total * 0.25;
				lane.nodes.forEach(function (node) {
					var box = node.el.querySelector('rect').getBBox();
					node.at = closestLength(lane.main, box.x + box.width / 2, box.y + box.height / 2);
				});
				lane.nodes.sort(function (a, b) { return a.at - b.at; });
				lane.pos = Math.min(share * lane.total, lane.total);
			});
			stops.length = 0;
			stepAt = -1;
			lanes.forEach(function (lane) { if (!lane.off) { lane.nodes.forEach(function (node) { stops.push({ lane: lane, node: node }); }); } });
			if (api.onMeasure) { api.onMeasure(); }
			arrows();
			lanes.forEach(function (lane) { if (!lane.off) { render(lane); } });
		}

		function tick(now) {
			var t0 = perf ? performance.now() : 0;
			var dt = Math.min(100, now - last);
			last = now;
			lanes.forEach(function (lane) {
				if (lane.off) { return; }
				if (lane.held > 0) {
					lane.held -= dt;
					if (lane.held <= 0) { lane.held = 0; if (lane.onRelease) { lane.onRelease(lane); } render(lane); }
					return;
				}
				var f = lane.slow && lane.pos >= lane.slow.from && lane.pos < lane.slow.to ? lane.slow.factor : 1;
				lane.pos += dt / lane.duration * lane.total * f;
				var end = lane.total + (lane.path === lane.main ? lane.dwell : 0);
				if (lane.pos >= end) { lane.pos -= end; if (lane.onLap) { lane.onLap(lane); } }
				if (lane.onMove) { lane.onMove(lane); }
				render(lane);
			});
			if (perf) { measure('diagrams', t0); }
			frame = window.requestAnimationFrame(tick);
		}

		function sync() {
			figure.classList.toggle('is-live', onScreen);
			figure.classList.toggle('is-paused', userPaused);
			var run = onScreen && !userPaused && !document.hidden && !document.querySelector('dialog[open]');
			if (run && !running) { running = true; last = performance.now(); frame = window.requestAnimationFrame(tick); }
			else if (!run && running) { running = false; window.cancelAnimationFrame(frame); }
		}

		function button(act) { return controls ? controls.querySelector('[data-act="' + act + '"]') : null; }

		function pause(on) {
			userPaused = on;
			if (api.onPause) { api.onPause(on); }
			var b = button('pause');
			if (b) { b.setAttribute('aria-pressed', String(on)); }
			if (say) { window.clearTimeout(quietTimer); say.setAttribute('aria-live', on ? 'polite' : 'off'); }
			sync();
		}

		/* put a lane back on its main path, awake, ready to be placed by hand */
		function settle(lane) {
			if (lane.onReset) { lane.onReset(lane); }
			lane.held = 0;
			wait(lane, false);
		}

		function goTo(index) {
			var stop = stops[index];
			stepAt = index;
			locked = false;
			pause(true);
			settle(stop.lane);
			stop.lane.pos = stop.node.at;
			/* one stage at a time: the other lane goes quiet until Play */
			lanes.forEach(function (lane) { if (lane !== stop.lane) { light(lane, null); } });
			render(stop.lane);
			setSay(stop.node.el.getAttribute('data-say'), true);
		}

		function step() {
			if (!stops.length) { return; }
			if (stepAt < 0) {
				/* continue from wherever the first lane is now */
				stops.forEach(function (stop, i) { if (stop.node === stop.lane.current && stepAt < 0) { stepAt = i; } });
			}
			goTo((stepAt + 1) % stops.length);
		}

		lanes.forEach(function (lane) {
			lane.nodes.forEach(function (node) {
				node.el.addEventListener('click', function () {
					for (var i = 0; i < stops.length; i++) { if (stops[i].node.el === node.el) { goTo(i); return; } }
				});
			});
		});

		var api = {
			figure: figure, svg: svg, lanes: lanes, actions: {},
			announce: announce, render: render, light: light, wait: wait, measure: layoutLanes,
			show: function () { onScreen = true; sync(); },
			hide: function () { onScreen = false; sync(); },
			sync: sync, pause: pause
		};

		if (controls) {
			controls.hidden = false;
			controls.addEventListener('click', function (event) {
				var b = event.target.closest('[data-act]');
				if (!b) { return; }
				var act = b.getAttribute('data-act');
				locked = false;
				if (act === 'pause') { stepAt = -1; pause(!userPaused); }
				else if (act === 'step') { step(); }
				else if (api.actions[act]) { api.actions[act](b); }
			});
		}

		var intro = say ? say.textContent : '';
		layoutLanes();
		setSay(intro, true);
		return api;
	}

	/* one full lap of a lane on its main path, rest at the end included (ms) */
	function lapTime(lane) { return lane.duration * (1 + lane.dwell / lane.total); }

	/* mode B wording: labels carry data-b, nodes carry data-say-b */
	function wording(d) {
		var labels = all('[data-b]', d.svg), nodes = all('[data-say-b]', d.svg);
		labels.forEach(function (el) { el._a = el.textContent; });
		nodes.forEach(function (el) { el._a = el.getAttribute('data-say'); });
		return function (b) {
			labels.forEach(function (el) { el.textContent = b ? el.getAttribute('data-b') : el._a; });
			nodes.forEach(function (el) { el.setAttribute('data-say', b ? el.getAttribute('data-say-b') : el._a); });
		};
	}

	/* a second path through some of the same nodes that runs instead of the first */
	function altLane(d, keep) {
		var a = d.lanes[0], b = d.lanes[1], word = wording(d);
		if (!a || !b) { return null; }
		b.nodes = a.nodes.filter(function (node) { return node.el.matches(keep); })
			.map(function (node) { return { el: node.el, at: 0 }; });
		b.off = true;
		d.wait(b, true);
		return function (useB) {
			var on = useB ? b : a, off = useB ? a : b;
			[on, off].forEach(function (lane) {
				if (lane.onReset) { lane.onReset(lane); }
				d.light(lane, null);
				lane.off = lane === off;
				lane.held = 0;
				lane.pos = 0;
				d.wait(lane, lane.off);
			});
			d.figure.classList.toggle('is-b', useB);
			word(useB);
			d.measure();
		};
	}

	/* two buttons, one pressed; each announces its own caption */
	function modes(d, acts, apply) {
		var says = [d.figure.querySelector('.sys-say').textContent, d.figure.getAttribute('data-say-b')];
		var current = 0;
		acts.forEach(function (act, i) {
			d.actions[act] = function () {
				if (i === current) { return; }
				current = i;
				acts.forEach(function (other, j) {
					d.figure.querySelector('[data-act="' + other + '"]').setAttribute('aria-pressed', String(i === j));
				});
				apply(i === 1);
				d.announce(says[i], true);
			};
		});
	}

	/* SuperDoc: Voice takes the full loop; Chat skips both speech services and has the
	   rule-based checks only. */
	function superDoc(d) {
		var swap = altLane(d, '.node--app, .node--gw, .node--agents, .node--guard');
		if (swap) { modes(d, ['voice', 'chat'], swap); }
		failCheck(d);
	}

	/* SuperDoc: "Fail a check", in both modes. The confirmed behaviour: a draft that failed
	   validation was held back and flagged for a clinician; the patient never got it. */
	function failCheck(d) {
		var alt = d.svg.querySelector('.sys-path--alt');
		var review = d.svg.querySelector('.tool--review');
		var box = d.svg.querySelector('.node--guard');
		if (!alt || !box) { return; }
		var label = box.querySelector('text');
		var name = label.textContent;
		var failing = false;

		d.lanes.forEach(function (lane) {
			var guard = lane.nodes.filter(function (node) { return node.el === box; })[0];
			var dots = [lane.packet, lane.glow];
			if (!guard) { return; }

			function back() {
				if (lane.path === lane.main) { return; }
				lane.path = lane.main; lane.pos = 0;
				lane.total = lane.mainTotal; lane.duration = lane.mainDuration;
				dots.forEach(function (dot) { if (dot) { dot.classList.remove('packet--held'); } });
				box.classList.remove('is-fail');
				label.textContent = name;
				if (review) { review.classList.remove('on'); }
			}

			lane.onMove = function () {
				if (!failing || lane.path !== lane.main || lane.pos < guard.at) { return; }
				d.light(lane, null);
				box.classList.add('is-fail');
				label.textContent = 'Held for review';
				dots.forEach(function (dot) { if (dot) { dot.classList.add('packet--held'); } });
				lane.path = alt; lane.pos = 0; lane.total = alt.getTotalLength(); lane.duration = 900;
				d.announce('This draft failed a check. It was held back and flagged for a clinician to review. The patient never ' +
					(d.figure.classList.contains('is-b') ? 'saw' : 'heard') + ' it.', true);
			};
			lane.onLap = function () {
				if (lane.path !== alt) { return; }
				lane.pos = lane.total;
				lane.held = 1600;
				if (review) { review.classList.add('on'); }
			};
			lane.onRelease = back;
			lane.onReset = back;
		});

		d.actions.fail = function (b) {
			failing = !failing;
			b.setAttribute('aria-pressed', String(failing));
			if (failing) {
				/* start at the agents, so the failed check is not a whole lap away */
				d.lanes.forEach(function (lane) {
					var agents = lane.nodes.filter(function (node) { return node.el.classList.contains('node--agents'); })[0];
					if (lane.off || !agents || lane.path !== lane.main) { return; }
					lane.held = 0;
					lane.pos = agents.at;
					d.render(lane);
				});
				d.pause(false);
			}
			d.announce(failing
				? 'This draft fails the validation layer.'
				: 'From the next lap, drafts pass the checks again.', true);
		};
	}

	/* RAG: index once, then only the answering lane loops and narrates. Unbatched, it
	   crawls through the reranker; no figure is shown for that case. */
	function ragLanes(d) {
		var index = d.lanes[0], answer = d.lanes[1];
		if (!index || !answer) { return; }
		index.quiet = true;
		index.onLap = function () {
			index.pos = index.total;
			index.held = Infinity;
			d.light(index, null);
			d.wait(index, true);
		};
		answer.held = lapTime(index);
		d.wait(answer, true);
		d.light(answer, null);
		answer.onRelease = function () { d.wait(answer, false); };

		var rerank = answer.nodes.filter(function (node) { return node.el.classList.contains('node--rerank'); })[0];
		var hybrid = answer.nodes.filter(function (node) { return node.el.classList.contains('node--hybrid'); })[0];
		if (!rerank || !hybrid) { return; }
		var swaps = all('[data-off]', d.svg);
		swaps.forEach(function (el) { el._on = el.textContent; });
		var sayOn = rerank.el.getAttribute('data-say');
		var sayOff = rerank.el.getAttribute('data-say-off');
		var batched = true;
		d.onMeasure = function () {
			answer.slow = batched ? null : { from: hybrid.at, to: rerank.at + 24, factor: 0.25 };
		};

		d.actions.batch = function (b) {
			batched = !batched;
			b.setAttribute('aria-pressed', String(batched));
			d.onMeasure();
			swaps.forEach(function (el) { el.textContent = batched ? el._on : el.getAttribute('data-off'); });
			all('.sys-metric, .sys-bracket', d.svg).forEach(function (el) { el.classList.toggle('is-off', !batched); });
			rerank.el.setAttribute('data-say', batched ? sayOn : sayOff);
			d.announce(batched ? sayOn : sayOff, true);
		};
	}

	/* MedScribe: live text while the clinician spoke, the diarized note after the
	   conversation. The two lanes take turns. Streaming sends words one by one; Chunked
	   waits for a chunk to fill, then sends a block. No timing is claimed for either. */
	function takeTurns(d) {
		var a = d.lanes[0], b = d.lanes[1];
		if (!a || !b) { return; }
		function turn(lane, other) {
			lane.onLap = function () {
				lane.pos = 0;
				lane.held = Infinity;
				d.wait(lane, true);
				if (other.held === Infinity) { other.held = 1; }
			};
			lane.onRelease = function () { d.wait(lane, false); };
		}
		turn(a, b);
		turn(b, a);
		b.onLap();

		var words = all('.word', d.svg), word = wording(d);
		var asr = a.nodes[0], live = a.nodes[1];
		var chunked = false, block = 0, full = false;
		function show(n) { words.forEach(function (w, i) { w.classList.toggle('is-off', i >= n); }); }

		a.onMove = function () {
			if (a.held > 0) { return; }
			if (!chunked) { show(Math.floor(clamp((a.pos - asr.at) / (live.at - asr.at)) * words.length + 0.01)); return; }
			if (block > 2) { return; }
			if (!full && a.pos >= asr.at) { a.pos = asr.at; a.held = 900; full = true; }
			else if (full && a.pos >= live.at) {
				full = false;
				show(++block * 3);
				if (block < 3) { a.pos = asr.at; }
			}
		};
		a.onRelease = function () {
			if (full) { return; }
			block = 0;
			show(0);
			d.wait(a, false);
		};
		/* a still picture is always the whole sentence */
		a.onReset = function () { full = false; show(words.length); };
		d.onPause = function (on) { if (on) { show(words.length); } };
		d.onMeasure = function () { a.slow = chunked ? { from: asr.at, to: live.at, factor: 2.5 } : null; };

		modes(d, ['stream', 'chunk'], function (on) {
			chunked = on;
			full = false;
			block = 0;
			word(on);
			d.onMeasure();
			d.wait(b, true);
			d.light(b, null);
			b.held = Infinity;
			b.pos = 0;
			a.held = 0;
			a.pos = 0;
			d.wait(a, false);
			show(0);
			d.render(a);
		});
	}

	var features = { superdoc: superDoc, rag: ragLanes, medscribe: takeTurns };
	var figures = all('[data-sys]');

	if (figures.length) {
		if (!hasIO()) {
			figures.forEach(function (figure) { figure.classList.add('is-seen'); });
		} else {
			var diagrams = new Map();
			figures.forEach(function (figure) {
				relayout(figure, phone.matches);
				var diagram = setupDiagram(figure);
				var feature = features[figure.getAttribute('data-sys')];
				if (feature) { feature(diagram); }
				diagrams.set(figure, diagram);
				syncs.push(diagram.sync);
			});

			var watcher = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					var diagram = diagrams.get(entry.target);
					if (entry.isIntersecting) {
						entry.target.classList.add('is-seen');
						diagram.show();
					} else {
						diagram.hide();
					}
				});
			}, { threshold: 0.35 });

			figures.forEach(function (figure) { watcher.observe(figure); });

			all('details').forEach(function (fold) {
				fold.addEventListener('toggle', function () {
					all('[data-sys]', fold).forEach(function (figure) { if (fold.open) { diagrams.get(figure).measure(); } });
				});
			});

			var swap = function () {
				diagrams.forEach(function (diagram) { relayout(diagram.figure, phone.matches); diagram.measure(); });
			};
			if (phone.addEventListener) { phone.addEventListener('change', swap); } else { phone.addListener(swap); }
		}
	}

	/* ------------------------------------------------------------ current section in the nav */

	/* a little below where links land, so a link's target is always the current one */
	function readingLine() {
		return (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 24;
	}

	/* onChange gets the last item (page order) whose top is at or above the reading line, or null.
	   The 1 px root ends on the line, so the observer and the test below share one edge. */
	function watchLine(items, onChange) {
		if (!items.length || !hasIO()) { return; }
		var io = null;
		var line = 0;
		var current;
		function apply() {
			var found = null;
			items.forEach(function (el) { if (el.getBoundingClientRect().top <= line) { found = el; } });
			if (found !== current) { current = found; onChange(found); }
		}
		function build() {
			if (io) { io.disconnect(); }
			line = Math.round(readingLine());
			io = new IntersectionObserver(apply, { rootMargin: (1 - line) + 'px 0px ' + (line - window.innerHeight) + 'px 0px' });
			items.forEach(function (el) { io.observe(el); });
			apply();
		}
		var jumps = new IntersectionObserver(apply);
		items.forEach(function (el) { jumps.observe(el); });
		build();
		window.addEventListener('resize', debounce(build, 150));
	}
	window.__watchLine = watchLine;

	var links = all('.nav-links a');

	if (links.length && hasIO()) {
		var byId = {};
		links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });

		var section = null;
		var contact = document.querySelector('.section--cta');
		var atContact = false;
		var mark = function () {
			var current = section && !atContact ? byId[section.id] : null;
			links.forEach(function (link) { link.classList.toggle('is-current', link === current); });
		};

		/* parts with no nav entry clear the marker, so it never points at the wrong section */
		watchLine(all('.hero, #index, .chapter, #about, .section--cta, .foot'), function (el) { section = el; mark(); });

		/* the contact section is short, so it may never reach the reading line */
		if (contact) {
			new IntersectionObserver(function (entries) {
				atContact = entries[entries.length - 1].isIntersecting;
				mark();
			}, { rootMargin: '0px 0px -50% 0px' }).observe(contact);
		}
	}

	/* ------------------------------------------------------------ the 58% line
	   A role or layer lights when its marker reaches the line (1 px observer root). */

	function lineWatch(items, offset, cls) {
		if (!items.length || !hasIO()) { return; }
		var io = null;
		function apply() {
			var mark = window.innerHeight * MARK;
			items.forEach(function (el) { el.classList.toggle(cls, el.getBoundingClientRect().top + offset < mark); });
		}
		function build() {
			if (io) { io.disconnect(); }
			var y = Math.round(window.innerHeight * MARK - offset);
			io = new IntersectionObserver(apply, { rootMargin: (-y) + 'px 0px ' + (y + 1 - window.innerHeight) + 'px 0px' });
			items.forEach(function (el) { io.observe(el); });
			apply();
		}
		var jumps = new IntersectionObserver(apply);
		items.forEach(function (el) { jumps.observe(el); });
		build();
		window.addEventListener('resize', debounce(build, 150));
	}

	var timeline = document.querySelector('.timeline');
	var strata = document.querySelector('[data-strata]');
	var rail = strata ? strata.querySelector('.strata-rail') : null;
	if (timeline) {
		lineWatch(all('li', timeline), 8, 'is-past'); /* phone: stop by stop */
		lineWatch([timeline], 4, 'is-past');          /* from 900 px: one horizontal rail */
	}
	lineWatch(all('.chapter-head .label'), 10, 'is-lit');
	if (strata) { lineWatch(all('.stratum', strata), 30, 'is-lit'); }

	/* ------------------------------------------------------------ one request, the whole page
	   From 900 px: a thread from the hero port down the gutter to the contact button, with
	   a stub to each chapter and a branch to the two rails, drawn by scroll position. */

	var thread = null, tick = null, parts = [], head = null, rails = { room: 0 };

	function docRect(el) {
		var r = el.getBoundingClientRect();
		return { l: r.left + window.scrollX, t: r.top + window.scrollY, w: r.width, h: r.height };
	}

	function layoutThread() {
		measureRails();
		if (!thread) { if (!nativeScroll) { update(); } return; }
		thread.textContent = '';
		parts = []; head = null;
		var cta = document.querySelector('.section--cta');
		if (window.innerWidth < 900 || !hero || !cta) {
			thread.style.height = '0';
			if (!nativeScroll) { update(); }
			return;
		}

		thread.style.height = '0';
		thread.style.height = document.documentElement.scrollHeight + 'px';
		var mark = window.innerHeight * MARK;
		var box = heroBox();
		var x = Math.round(box.l + window.scrollX) + 0.5;
		var y0 = box.b + window.scrollY - RADIUS;
		var y1 = docRect(cta).t;

		function add(d, a, b) {
			var track = document.createElementNS(SVGNS, 'path');
			track.setAttribute('class', 'thread-track');
			track.setAttribute('d', d);
			var path = document.createElementNS(SVGNS, 'path');
			path.setAttribute('d', d);
			path.setAttribute('pathLength', '1');
			path.style.setProperty('--a', a.toFixed(1) + 'px');
			path.style.setProperty('--b', b.toFixed(1) + 'px');
			thread.appendChild(track);
			thread.appendChild(path);
			parts.push({ el: path, a: a, b: b });
		}
		function branch(yLine, tx, ty) {
			var a = yLine - mark;
			add('M' + x + ',' + yLine + 'H' + tx.toFixed(1) + 'V' + ty.toFixed(1), a, a + window.innerHeight * 0.22);
		}

		add('M' + x + ',' + y0 + 'V' + y1, y0 - mark, y1 - mark);

		all('.chapter-head .label').forEach(function (label) {
			var l = docRect(label), y = Math.round(l.t + l.h / 2) + 0.5;
			if (l.l - x >= 12) { add('M' + x + ',' + y + 'H' + (l.l - 5).toFixed(1), y - mark, y - mark + 40); }
		});
		if (timeline) {
			var r = docRect(timeline);
			branch(r.t + 4.5, r.l, r.t + 4.5);
		}
		if (rail) {
			var s = docRect(rail), sx = s.l + s.w / 2;
			if (s.h && sx - x >= 12) { branch(s.t, sx, s.t); }
		}
		var mail = cta.querySelector('.cta-actions .btn');
		if (mail) {
			var m = docRect(mail);
			branch(y1, m.l + m.w / 2, m.t);
		}

		head = document.createElementNS(SVGNS, 'circle');
		head.setAttribute('r', '4');
		head.setAttribute('cx', x);
		head.setAttribute('cy', y0);
		head.style.setProperty('--a', (y0 - mark).toFixed(1) + 'px');
		head.style.setProperty('--b', (y1 - mark).toFixed(1) + 'px');
		head.style.setProperty('--len', (y1 - y0).toFixed(1) + 'px');
		head._a = y0 - mark; head._b = y1 - mark; head._len = y1 - y0;
		thread.appendChild(head);
		if (!nativeScroll) { update(); }
	}

	if (hero && document.querySelector('.section--cta')) {
		thread = document.createElementNS(SVGNS, 'svg');
		thread.setAttribute('class', 'thread');
		thread.setAttribute('aria-hidden', 'true');
		thread.setAttribute('focusable', 'false');
		document.body.insertBefore(thread, document.body.firstChild);
		tick = document.createElement('span');
		tick.className = 'thread-tick';
		tick.setAttribute('aria-hidden', 'true');
		document.body.appendChild(tick);

		var reflow = debounce(layoutThread, 120);
		layoutThread();
		window.addEventListener('load', layoutThread);
		if (document.fonts && document.fonts.ready) { document.fonts.ready.then(layoutThread); }
		if ('ResizeObserver' in window) { new ResizeObserver(reflow).observe(document.body); }
		window.addEventListener('resize', reflow);
	}

	/* the contact button rings once when the last branch is drawn */
	var mailButton = document.querySelector('.section--cta .cta-actions .btn');
	if (mailButton && hasIO()) {
		var arrived = new IntersectionObserver(function (entries) {
			if (!entries[0].isIntersecting) { return; }
			arrived.disconnect();
			window.requestAnimationFrame(function () { mailButton.parentNode.classList.add('is-delivered'); });
		}, { rootMargin: '-36% 0px -64% 0px' });
		arrived.observe(document.querySelector('.section--cta'));
	}

	/* ------------------------------------------------------------ scroll fallback
	   No scroll timelines: one passive listener, one rAF update. */

	/* positions are measured on layout changes only, so a scroll frame reads nothing but scrollY */
	function measureRails() {
		if (timeline) { rails.tl = docRect(timeline); }
		if (rail && rail.offsetHeight) { rails.st = docRect(rail); strata.style.setProperty('--rail-h', rails.st.h.toFixed(1) + 'px'); }
		rails.room = document.documentElement.scrollHeight - window.innerHeight;
	}

	function update() {
		var t0 = perf ? performance.now() : 0;
		var vh = window.innerHeight, mark = vh * MARK, y = window.scrollY;
		if (rails.tl) { timeline.style.setProperty('--progress', clamp((y + mark - rails.tl.t - 8) / (rails.tl.h - 16)).toFixed(4)); }
		if (rails.st) { strata.style.setProperty('--p', clamp((y + mark - rails.st.t) / rails.st.h).toFixed(4)); }
		if (!reduced) {
			parts.forEach(function (part) { part.el.style.strokeDashoffset = (1 - clamp((y - part.a) / (part.b - part.a))).toFixed(4); });
			if (head) { head.style.transform = 'translateY(' + (clamp((y - head._a) / (head._b - head._a)) * head._len).toFixed(1) + 'px)'; }
			if (tick) {
				tick.style.transform = 'translateY(' + (clamp(rails.room > 0 ? y / rails.room : 0) * (vh - 18)).toFixed(1) + 'px)';
			}
		}
		if (perf) { measure('scroll', t0); }
	}

	if (!nativeScroll) {
		var pending = false;
		window.addEventListener('scroll', function () {
			if (!pending) { pending = true; window.requestAnimationFrame(function () { pending = false; update(); }); }
		}, { passive: true });
		if (!thread) {
			window.addEventListener('resize', layoutThread);
			if ('ResizeObserver' in window) { new ResizeObserver(debounce(layoutThread, 120)).observe(document.body); }
		}
		layoutThread();
	}

	/* ------------------------------------------------------------ windows the Back button closes
	   Opening adds one same-page history entry, and every way of closing goes back through it. */

	function overlayOf() { return (history.state && history.state.overlay) || ''; }
	function clearOverlay() {
		var state = {};
		Object.keys(history.state).forEach(function (key) { if (key !== 'overlay') { state[key] = history.state[key]; } });
		history.replaceState(Object.keys(state).length ? state : null, '');
	}

	function withBack(dialog, show, hide) {
		var id = dialog.id;
		var active = false;
		var leaving = false; /* so a second press can't go back twice */

		function open() {
			if (active) { return; }
			active = true;
			history.pushState({ overlay: id }, '');
			show();
		}
		function close() {
			if (!active || leaving) { return; }
			leaving = true;
			history.back();
		}

		window.addEventListener('popstate', function () {
			if (active && overlayOf() !== id) {
				active = false;
				leaving = false;
				hide();
			} else if (!active && overlayOf() === id) {
				clearOverlay(); /* Forward never opens it */
			}
		});
		dialog.addEventListener('cancel', function (event) { event.preventDefault(); close(); });
		dialog.addEventListener('close', close); /* the browser may close it without asking */

		/* a reload with it open: the entry stays, but nothing is open */
		if (overlayOf() === id) { clearOverlay(); }

		return { open: open, close: close };
	}
	window.__withBack = withBack;

	/* ------------------------------------------------------------ films */

	/* without the script the link plays the mp4; the poster loads only on interest */
	all('[data-film]').forEach(function (filmButton) {
		var dialog = document.getElementById('film-' + filmButton.getAttribute('data-film'));
		if (!dialog || typeof dialog.showModal !== 'function') { return; }
		var film = dialog.querySelector('video');
		var close = dialog.querySelector('.film-close');
		var full = dialog.querySelector('.film-full');
		var thumb = filmButton.querySelector('.film-btn-thumb');
		var morph = !reduced && !!document.startViewTransition && !!thumb && !!film;
		var run = 0;        /* only the newest transition may finish its work */
		var opening = null; /* the opening transition, while it runs */

		function poster() {
			var src = film && film.getAttribute('data-poster');
			if (src && !film.getAttribute('poster')) { film.setAttribute('poster', src); }
		}
		filmButton.addEventListener('pointerenter', poster);
		filmButton.addEventListener('focus', poster);

		function clearNames() {
			thumb.style.viewTransitionName = '';
			film.style.viewTransitionName = '';
		}

		/* with view transitions the thumbnail grows into the player and shrinks back */
		function show() {
			var mine = ++run;
			poster();
			if (!morph) { dialog.showModal(); syncAll(); play(film); return; }
			thumb.style.viewTransitionName = 'film';
			var vt = opening = document.startViewTransition(function () {
				if (mine !== run) { return; } /* closed before it could open */
				thumb.style.viewTransitionName = '';
				dialog.showModal();
				film.style.viewTransitionName = 'film';
				syncAll();
			});
			vt.ready.catch(function () {}); /* rejects when it's skipped */
			vt.finished.then(function () {
				if (mine !== run) { return; }
				opening = null;
				film.style.viewTransitionName = '';
				play(film);
			});
		}

		function hide() {
			var mine = ++run;
			if (opening || !morph || !dialog.open) {
				if (opening) { opening.skipTransition(); opening = null; }
				if (morph) { clearNames(); }
				if (dialog.open) { dialog.close(); } else { closed(); }
				return;
			}
			film.pause();
			film.style.viewTransitionName = 'film';
			var vt = document.startViewTransition(function () {
				if (mine !== run) { return; }
				film.style.viewTransitionName = '';
				dialog.close();
				thumb.style.viewTransitionName = 'film';
			});
			vt.ready.catch(function () {});
			vt.finished.then(function () { if (mine === run) { thumb.style.viewTransitionName = ''; } });
		}

		function closed() {
			if (film) { film.pause(); }
			filmButton.focus({ preventScroll: true });
			syncAll();
		}

		var win = withBack(dialog, show, hide);
		filmButton.addEventListener('click', function (event) { event.preventDefault(); win.open(); });
		if (close) { close.addEventListener('click', win.close); }
		dialog.addEventListener('click', function (event) {
			if (event.target === dialog) { win.close(); }
		});
		dialog.addEventListener('close', closed);

		/* older iPhones only have the second call; if both fail, the film plays on in the window */
		if (full && film) {
			full.addEventListener('click', function () {
				try {
					if (film.requestFullscreen) {
						var attempt = film.requestFullscreen();
						if (attempt && attempt.catch) { attempt.catch(function () {}); }
					} else if (film.webkitEnterFullscreen) {
						film.webkitEnterFullscreen();
					}
				} catch (error) {}
			});
		}
	});

	/* ------------------------------------------------------------ year */

	var year = document.getElementById('year');
	if (year) { year.textContent = new Date().getFullYear(); }
}());
