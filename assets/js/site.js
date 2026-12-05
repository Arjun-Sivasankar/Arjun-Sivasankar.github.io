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

	/* The portrait is short, muted and plays once, so it also plays under reduced
	   motion (decided in 42c37c4; do not gate it). */
	var heroWaits = false;
	function startHero(fromTop) {
		/* a project link opens with the hero hidden: the portrait waits until it shows */
		if (reel && hero && !hero.offsetParent) { heroWaits = true; return; }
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

	window.addEventListener('viewchange', function () {
		if (heroWaits && hero.offsetParent) { heroWaits = false; startHero(true); }
	});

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

	/* there is no full-screen intro: the portrait plays in the hero as soon as the page is ready */
	startHero(false);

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

	var features = { rag: ragLanes };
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
			/* a project that was hidden when the page loaded is measured when it opens (views.js) */
			window.addEventListener('viewchange', function () {
				diagrams.forEach(function (diagram) { if (diagram.figure.offsetParent) { diagram.measure(); } });
			});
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
			items.forEach(function (el) { if (el.getClientRects().length && el.getBoundingClientRect().top <= line) { found = el; } }); /* hidden parts never count */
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

	var links = all('.nav-links a[href^="#"]');

	if (links.length && hasIO()) {
		var byId = {};
		links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });

		var section = null;
		var contact = document.querySelector('.section--cta');
		var atContact = false;
		var mark = function () {
			var current = section && !atContact ? byId[section.classList.contains('chapter') ? 'index' : section.id] : null;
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

	/* ------------------------------------------------------------ the two rails
	   The path rail and the stack rail are measured on layout changes only. */

	var rails = { room: 0 };

	function docRect(el) {
		var r = el.getBoundingClientRect();
		return { l: r.left + window.scrollX, t: r.top + window.scrollY, w: r.width, h: r.height };
	}

	function layoutRails() {
		measureRails();
		if (!nativeScroll) { update(); }
	}

	var reflow = debounce(layoutRails, 120);
	layoutRails();
	window.addEventListener('load', layoutRails);
	if (document.fonts && document.fonts.ready) { document.fonts.ready.then(layoutRails); }
	if ('ResizeObserver' in window) { new ResizeObserver(reflow).observe(document.body); }
	window.addEventListener('resize', reflow);

	/* the contact button rings once when the reader reaches it */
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
		if (perf) { measure('scroll', t0); }
	}

	if (!nativeScroll) {
		var pending = false;
		window.addEventListener('scroll', function () {
			if (!pending) { pending = true; window.requestAnimationFrame(function () { pending = false; update(); }); }
		}, { passive: true });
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
