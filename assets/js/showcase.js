/* The project interactives. Every number is read from the page (tables, lists, data-*),
   so the page is complete without this file. Nothing is set up until it is 600 px away. */
(function () {
	'use strict';
	if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) { return; }

	var SVGNS = 'http://www.w3.org/2000/svg';
	var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* Under reduced motion nothing starts by itself. The race and "Build it up" still run
	   when pressed: the real wait is the point, and Stop / Show all end it. The fitness
	   demo does not: its slider and "Next pose" already teach it. */
	var raceStill = false, ladderStill = false, poseStill = reduced;
	var perf = /[?&]perf\b/.test(location.search);
	var syncs = window.__syncs || [];

	/* ------------------------------------------------------------ helpers */

	function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
	function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
	function num(el, name) { return Number(el.getAttribute('data-' + name)); }

	function svg(tag, attrs, parent, text) {
		var el = document.createElementNS(SVGNS, tag);
		Object.keys(attrs || {}).forEach(function (key) { el.setAttribute(key, attrs[key]); });
		if (text !== undefined) { el.textContent = text; }
		if (parent) { parent.appendChild(el); }
		return el;
	}

	function html(tag, cls, text, parent) {
		var el = document.createElement(tag);
		if (cls) { el.className = cls; }
		if (text !== undefined) { el.textContent = text; }
		if (parent) { parent.appendChild(el); }
		return el;
	}

	function pressed(buttons, test) {
		buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(!!test(b))); });
	}

	/* draws at the real width of the box, so one SVG unit is one CSS pixel and the labels
	   keep their size; draws again when the width changes */
	function atWidth(box, draw) {
		var last = 0;
		new ResizeObserver(function (entries) {
			var w = Math.round(entries[0].contentRect.width);
			/* next frame: drawing here would resize the box inside its own notification */
			if (w && w !== last) { last = w; window.requestAnimationFrame(function () { draw(w); }); }
		}).observe(box);
	}

	/* a frame loop that runs only while it is wanted, on screen, in a visible tab and not
	   behind a dialog; returns the function to call when `wanted` may have changed */
	function loop(root, wanted, frame) {
		var running = false, visible = false, id = 0, last = 0;
		function tick(now) {
			var t0 = perf ? performance.now() : 0;
			var dt = Math.max(0, now - last);
			last = now;
			frame(dt);
			if (perf) {
				var m = window.__motion.showcase || (window.__motion.showcase = { n: 0, sum: 0, max: 0 });
				var cost = performance.now() - t0;
				m.n++; m.sum += cost; if (cost > m.max) { m.max = cost; }
			}
			if (running) { id = window.requestAnimationFrame(tick); }
		}
		function sync() {
			var run = wanted() && visible && !document.hidden && !document.querySelector('dialog[open]');
			if (run && !running) { running = true; last = performance.now(); id = window.requestAnimationFrame(tick); }
			else if (!run && running) { running = false; window.cancelAnimationFrame(id); }
		}
		new IntersectionObserver(function (entries) {
			visible = entries[entries.length - 1].isIntersecting;
			sync();
		}).observe(root);
		syncs.push(sync);
		return sync;
	}

	/* ------------------------------------------------------------ clinical-rag-eval
	   Recall@k against p95 latency. One y scale for every k, so the gap between pipelines
	   visibly closes from rank 1 to rank 10. */

	function ragChart(root) {
		var plot = root.querySelector('.rag-plot');
		var panel = root.querySelector('.rag-panel');
		var key = panel.querySelector('.rag-key');
		var rows = all('.rag-table tbody tr', root.closest('article'));
		var order = [];
		rows.forEach(function (row) { var id = row.getAttribute('data-id'); if (order.indexOf(id) < 0) { order.push(id); } });
		var short = { bm25: 'BM25', dense: 'Dense', rrf: 'Hybrid RRF', dbsf: 'Hybrid DBSF', bge: 'bge-reranker', minilm: 'MiniLM', medcpt: 'MedCPT' };
		var below = { bm25: 1, dense: 1, bge: 1 };
		var shapes = { none: 'M-6,0a6,6 0 1,0 12,0a6,6 0 1,0 -12,0', chunks: 'M0,-8L8,0L0,8L-8,0Z', abstracts: 'M-6,-6H6V6H-6Z' };
		var take = root.querySelector('.rag-take');
		var k = '1', mode = 'chunks', sel = 'bge';
		var marks = {}, front = null, X = null, Y = null, timer = 0;

		/* a pipeline without a reranker has one row; a reranker has one per mode */
		function rowOf(id, wantedMode) {
			return rows.filter(function (row) {
				var fam = row.getAttribute('data-fam');
				return row.getAttribute('data-id') === id && (fam === 'none' || fam === (wantedMode || mode));
			})[0];
		}
		function at(row) { return { x: X(num(row, 'p95')), y: Y(num(row, 'r' + k)) }; }

		function draw(W) {
			var small = W < 480, H = small ? 300 : 360, L = 40, R = 16, T = 26, B = 40;
			X = function (ms) { return L + ms / 280 * (W - L - R); };
			Y = function (r) { return H - B - (r - 0.64) / 0.36 * (H - T - B); };
			all('svg', plot).forEach(function (old) { plot.removeChild(old); });
			var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' }, plot);
			s._name = svg('title', {}, s);
			[0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1].forEach(function (r) {
				svg('line', { 'class': 'rp-grid', x1: L, x2: W - R, y1: Y(r), y2: Y(r) }, s);
				svg('text', { 'class': 'rp-axis', x: L - 7, y: Y(r) + 4, 'text-anchor': 'end' }, s, r.toFixed(2));
			});
			(small ? [0, 100, 200] : [0, 50, 100, 150, 200, 250]).forEach(function (ms) {
				svg('text', { 'class': 'rp-axis', x: X(ms), y: H - B + 17, 'text-anchor': 'middle' }, s, ms);
			});
			svg('text', { 'class': 'rp-title', x: W - R, y: H - 5, 'text-anchor': 'end' }, s, 'end-to-end p95, ms (left is faster)');
			s._title = svg('text', { 'class': 'rp-title', x: 4, y: 13 }, s);
			s._links = svg('g', {}, s);
			front = svg('path', { 'class': 'rp-front' }, s);
			order.forEach(function (id) {
				var g = svg('g', { 'class': 'rp-mark' }, s);
				svg('circle', { 'class': 'rp-hit', r: 22 }, g);
				svg('path', { 'class': 'rp-shape' }, g);
				svg('text', {}, g, short[id]);
				g.addEventListener('click', function () { sel = id; update(); });
				g.addEventListener('mouseenter', function () { if (sel !== id) { sel = id; update(); } });
				marks[id] = g;
			});
			plot._svg = s;
			update();
		}

		function update(moving) {
			plot._svg._title.textContent = 'Recall@' + k;
			plot._svg._name.textContent = 'Recall@' + k + ' against p95 latency. ' + take.getAttribute('data-k' + k);
			if (take.textContent !== take.getAttribute('data-k' + k)) { take.textContent = take.getAttribute('data-k' + k); }
			var links = plot._svg._links;
			links.textContent = '';
			order.forEach(function (id) {
				var g = marks[id], row = rowOf(id), p = at(row), fam = row.getAttribute('data-fam');
				g.setAttribute('data-fam', fam);
				g.querySelector('.rp-shape').setAttribute('d', shapes[fam]);
				g.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
				g.classList.toggle('is-sel', id === sel);
				g.classList.toggle('is-moving', !!moving && !reduced && (moving === 'k' || fam !== 'none'));
				/* dense and the two fusions sit on top of each other: named only when picked */
				var text = g.querySelector('text');
				text.style.display = id === sel || ['dense', 'rrf', 'dbsf'].indexOf(id) < 0 ? '' : 'none';
				/* on chunks the low bge mark is labelled at its side, clear of the axis below it */
				var side = id === 'bge' && fam === 'chunks';
				text.setAttribute('x', side ? -14 : 0);
				text.setAttribute('y', side ? 4 : below[id] ? 23 : -13);
				text.setAttribute('text-anchor', side ? 'end' : 'middle');
				if (fam !== 'none') {
					var a = at(rowOf(id, 'chunks')), b = at(rowOf(id, 'abstracts'));
					svg('line', { 'class': 'rp-link', x1: a.x, y1: a.y, x2: b.x, y2: b.y }, links);
					[a, b].forEach(function (end) { svg('circle', { 'class': 'rp-end', cx: end.x, cy: end.y, r: 3 }, links); });
				}
			});
			/* the picked mark is drawn last; a node that is moved in the DOM would lose its transition */
			if (plot._svg.lastChild !== marks[sel]) { plot._svg.appendChild(marks[sel]); }

			/* the frontier: marks no other mark beats on both axes */
			var best = 0;
			var d = order.map(function (id) { return rowOf(id); })
				.sort(function (a, b) { return num(a, 'p95') - num(b, 'p95'); })
				.filter(function (row) { var r = num(row, 'r' + k); if (r <= best) { return false; } best = r; return true; })
				.map(function (row) { var p = at(row); return p.x.toFixed(1) + ',' + p.y.toFixed(1); });
			front.setAttribute('d', 'M' + d.join('L'));
			if (moving) {
				front.style.opacity = 0;
				window.clearTimeout(timer);
				timer = window.setTimeout(function () {
					front.style.opacity = '';
					order.forEach(function (id) { marks[id].classList.remove('is-moving'); });
				}, reduced ? 0 : 750);
			}
			detail(rowOf(sel));
		}

		function detail(row) {
			var t = row.cells, enc = num(row, 'enc'), search = num(row, 'search'), rerank = num(row, 'rerank');
			if (panel._row === row) { return; }
			panel._row = row;
			panel.textContent = '';
			html('h4', '', t[0].textContent, panel);
			html('p', '', 'Recall@1 ' + t[1].textContent + ', @5 ' + t[2].textContent + ', @10 ' + t[3].textContent +
				'. MRR@10 ' + t[4].textContent + ', nDCG@10 ' + t[5].textContent + '.', panel);
			html('p', '', 'Recall@1: ' + row.getAttribute('data-sig'), panel);
			html('p', '', 'End to end ' + num(row, 'p50') + ' ms p50, ' + num(row, 'p95') + ' ms p95. Median stages: query encoding ' +
				(enc ? enc : 'under 1') + ' ms, search ' + search + ' ms' + (rerank ? ', reranking ' + rerank + ' ms.' : '.'), panel);
			var bar = html('div', 'rag-stack', undefined, panel);
			bar.setAttribute('aria-hidden', 'true');
			[['s-enc', enc], ['s-search', search], ['s-rerank', rerank]].forEach(function (part) {
				html('span', part[0], undefined, bar).style.width = (part[1] / 2).toFixed(1) + '%'; /* 200 ms across */
			});
			panel.appendChild(key);
		}

		function move(by) {
			sel = order[(order.indexOf(sel) + by + order.length) % order.length];
			update();
		}

		var ks = all('[data-k]', root), ms = all('[data-mode]', root);
		root.addEventListener('click', function (event) {
			var b = event.target.closest('button');
			if (!b) { return; }
			if (b.hasAttribute('data-k')) {
				k = b.getAttribute('data-k');
				pressed(ks, function (x) { return x === b; });
				update('k');
			} else if (b.hasAttribute('data-mode')) {
				mode = b.getAttribute('data-mode');
				pressed(ms, function (x) { return x === b; });
				update('mode');
			} else if (b.hasAttribute('data-step')) { move(num(b, 'step')); }
		});
		plot.addEventListener('keydown', function (event) {
			var by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
			if (by) { event.preventDefault(); move(by); }
		});
		atWidth(plot, draw);
	}

	/* ------------------------------------------------------------ fhir-agent-bench
	   Opens on its most telling run: a lookup before a refusal. Step through that, through
	   any gold trace, or through a scripted mistake for the chosen question. */

	function traces(root) {
		var list = all('.trace', root);
		var audit = root.querySelector('.audit');
		var scores = root.querySelector('.scores');
		var status = root.querySelector('.fab-status');
		var why = root.querySelector('.fab-why');
		var picks = all('button[data-q]', root);
		var mistakeButton = root.querySelector('button[data-mistake]');
		var correctButton = root.querySelector('button[data-correct]');
		var moves = all('button[data-move]', root);
		var actors = { ask: 'agent', call: 'server', result: 'store', error: 'server', answer: 'agent', refuse: 'agent' };
		var question = 'q034', mistake = 1, steps = [], shown = 0, current = null;

		function runs(wrong) {
			return list.filter(function (trace) {
				return trace.getAttribute('data-q') === question && trace.hasAttribute('data-mistake') === wrong;
			});
		}

		/* mistake 0 is the gold run, 1 and up are this question's scripted mistakes */
		function open(atEnd) {
			var wrong = runs(true);
			current = mistake ? wrong[mistake - 1] : runs(false)[0];
			list.forEach(function (trace) { trace.classList.toggle('is-shown', trace === current); });
			steps = all('li', current);
			pressed(picks, function (b) { return b.getAttribute('data-q') === question; });
			/* on a phone the questions scroll sideways: keep the chosen one in view */
			picks.forEach(function (b) { if (b.getAttribute('data-q') === question) { b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - 60; } });
			mistakeButton.textContent = mistake && mistake < wrong.length ? 'Show another mistake' : 'Make a mistake';
			mistakeButton.setAttribute('aria-disabled', String(mistake >= wrong.length));
			correctButton.setAttribute('aria-disabled', String(!mistake));
			why.textContent = !wrong.length ? 'There is no example mistake for this question. Try Last 3 HbA1c or Prescribe.'
				: !mistake ? 'This is the correct run.'
					: wrong.length === 1 ? 'This is the only example mistake for this question.'
						: 'Example mistake ' + mistake + ' of ' + wrong.length + ' for this question.';
			go(atEnd ? steps.length : 1);
		}

		function go(n) {
			shown = clamp(n, 1, steps.length);
			var now = steps[shown - 1], kind = now.getAttribute('data-kind'), done = shown === steps.length;
			steps.forEach(function (li, i) {
				li.classList.toggle('is-hidden', i >= shown);
				li.classList.toggle('is-now', li === now && kind === 'call');
			});
			all('.fab-strip li', root).forEach(function (li) {
				li.classList.toggle('on', li.getAttribute('data-actor') === actors[kind]);
			});

			/* one audit line per finished call, the rejected ones included */
			var lines = steps.slice(0, shown).filter(function (li) { return li.hasAttribute('data-audit'); });
			audit.textContent = '';
			lines.forEach(function (li) {
				html('li', li.getAttribute('data-kind') === 'error' ? 'is-err' : '', li.getAttribute('data-audit'), audit);
			});
			if (!lines.length) { html('li', 'audit-empty', done ? 'No calls were made.' : 'No calls yet.', audit); }

			var values = current.getAttribute('data-scores').split(' ');
			scores.classList.toggle('is-done', done);
			all('li', scores).forEach(function (li, i) {
				li.querySelector('b').textContent = done ? values[i] : '';
				li.classList.toggle('is-low', done && Number(values[i]) < 1);
			});
			moves.forEach(function (b) {
				b.setAttribute('aria-disabled', String(num(b, 'move') < 0 ? shown === 1 : done));
			});
			status.textContent = 'Step ' + shown + ' of ' + steps.length + ': ' + now.textContent.replace(/\s+/g, ' ').trim();
		}

		root.addEventListener('click', function (event) {
			var b = event.target.closest('button'), li = event.target.closest('.trace li');
			if (b && b.getAttribute('aria-disabled') === 'true') { return; }
			if (b && b.hasAttribute('data-q')) { question = b.getAttribute('data-q'); mistake = 0; open(); }
			else if (b && b.hasAttribute('data-mistake')) { mistake++; open(); }
			else if (b && b.hasAttribute('data-correct')) { mistake = 0; open(true); }
			else if (b && b.hasAttribute('data-move')) { go(shown + num(b, 'move')); }
			else if (li && !li.classList.contains('is-hidden')) { go(steps.indexOf(li) + 1); }
		});
		root.addEventListener('keydown', function (event) {
			var by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
			if (by) { event.preventDefault(); go(shown + by); }
		});
		open(true);
	}

	/* ------------------------------------------------------------ VoiceAgent: race to first audio
	   One clock. A lane fills until its measured time to first audio, then its wave starts. */

	function race(root) {
		var scrub = root.querySelector('[data-scrub]');
		var out = scrub.parentNode.querySelector('output');
		var speak = root.querySelector('[data-speak]');
		var END = Number(scrub.max), COLD = num(root, 'cold');
		var t = END, running = false, cold = false, speed = false;
		var lanes = all('.race-lanes li', root).map(function (el) {
			return { el: el, first: num(el, 'first'), gpu: el.hasAttribute('data-gpu'), val: el.querySelector('.lane-val'), label: el.querySelector('.lane-val').textContent };
		});

		function render() {
			var started = 0;
			lanes.forEach(function (lane) {
				var extra = cold && lane.gpu ? COLD : 0, at = lane.first + extra, heard = t >= at;
				if (heard) { started++; }
				lane.el.style.setProperty('--f', (Math.min(t, at) / END).toFixed(4));
				lane.el.style.setProperty('--at', (at / END).toFixed(4));
				lane.el.style.setProperty('--c', (Math.min(t, extra) / END).toFixed(4));
				lane.el.classList.toggle('is-filling', running && !heard);
				lane.el.classList.toggle('is-heard', heard);
				lane.el.classList.toggle('is-sounding', running && heard);
				lane.val.textContent = speed ? lane.val.getAttribute('data-x')
					: !heard ? 'waiting' : extra ? lane.label + ' + about ' + COLD + ' s' : lane.label;
			});
			out.textContent = t.toFixed(2) + ' s';
			scrub.value = t;
			scrub.setAttribute('aria-valuetext', t.toFixed(2) + ' seconds, ' + started + ' of ' + lanes.length + ' lanes have started');
			speak.textContent = running ? 'Stop' : 'Speak';
		}

		var sync = loop(root, function () { return running; }, function (dt) {
			t = Math.min(END, t + dt / 1000);
			if (t === END) { stop(); } else { render(); }
		});
		function stop() { running = false; sync(); render(); }

		speak.addEventListener('click', function () {
			if (running) { stop(); return; }
			t = 0;
			running = true;
			render();
			sync();
		});
		speak.hidden = raceStill;
		scrub.addEventListener('input', function () {
			t = Number(scrub.value);
			if (running) { stop(); } else { render(); }
		});
		root.querySelector('[data-cold]').addEventListener('click', function (event) {
			cold = !cold;
			event.currentTarget.setAttribute('aria-pressed', String(cold));
			root.querySelector('.race-cold-note').hidden = !cold;
			render();
		});
		root.querySelector('[data-speed]').addEventListener('click', function (event) {
			speed = !speed;
			event.currentTarget.setAttribute('aria-pressed', String(speed));
			render();
		});

		/* the two findings are plain text without the script, and switches with it */
		var chips = all('.race-chips li', root).map(function (li) {
			var b = html('button', 'sys-btn', li.textContent);
			b.type = 'button';
			b.setAttribute('aria-pressed', 'false');
			li.textContent = '';
			li.appendChild(b);
			b.addEventListener('click', function () {
				var on = b.getAttribute('aria-pressed') !== 'true', tag = on ? li.getAttribute('data-for') : '';
				pressed(chips, function (x) { return x === b && on; });
				lanes.forEach(function (lane) {
					lane.el.classList.toggle('is-flag', on && lane.el.getAttribute('data-chip') === tag);
					lane.el.classList.toggle('is-dim', on && lane.el.getAttribute('data-chip') !== tag);
				});
			});
			return b;
		});
		render();
	}

	/* ------------------------------------------------------------ thesis, part A: the ladder */

	function ladder(root) {
		var plot = root.querySelector('.ladder-plot');
		var say = root.querySelector('.ladder-say');
		var build = root.querySelector('[data-build]');
		var article = root.closest('article'); /* the tables are in Details */
		var tables = { all: all('.ladder-table tbody tr', article), tail: all('.ladder-tail tbody tr', article) };
		var backbone = 1, scope = 'all', shown = 0, clock = 0, building = false, items = [], W = 0;

		function value(row) { return Number(row.cells[backbone + 1].textContent); }
		function signed(v) { return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(4); }
		function label(row) { return row.getAttribute('data-short') || row.cells[0].textContent; }

		function draw() {
			if (!W) { return; }
			var rows = tables[scope], small = W < 640;
			var left = small ? 0 : 236, rowH = small ? 46 : 38, barH = 18, top = 6;
			var full = W - left - (small ? 118 : 130), max = scope === 'all' ? 0.55 : 0.22;
			var base = value(rows[scope === 'all' ? 2 : 0]);
			var first = scope === 'all' ? 2 : 0;
			var after = rows.slice(first + 1), barsH = rows.length * rowH + top;
			var H = barsH + 34 + after.length * 24;
			plot.textContent = '';
			var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H }, plot);
			items = rows.map(function (row, i) {
				var v = value(row), y = top + i * rowH, by = small ? y + 20 : y + 6, w = v / max * full;
				var more = i > first ? ', ' + signed(v - base) + ' from step 3' : '';
				var g = svg('g', { 'class': 'lad-row ' + row.className, tabindex: 0, role: 'button', 'aria-label': label(row) + ': ' + v.toFixed(4) + more }, s);
				svg('text', { 'class': 'lad-label', x: 0, y: small ? y + 14 : by + 13 }, g, label(row));
				svg('rect', { 'class': 'lad-track', x: left, y: by, width: full, height: barH, rx: 4 }, g);
				var bar = svg('rect', { 'class': 'lad-bar', x: left, y: by, width: w.toFixed(1), height: barH, rx: 4 }, g);
				function pick() { tell(i); }
				g.addEventListener('click', pick);
				g.addEventListener('keydown', function (event) {
					if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(); }
				});
				return { g: g, bar: bar, extra: [], x: left + w + 8, y: by + 13, value: v, row: row };
			});
			/* where the model stood before any graph: the dip and the gains read against it */
			var x = (left + base / max * full).toFixed(1);
			svg('line', { 'class': 'lad-ref', x1: x, x2: x, y1: top + first * rowH + (small ? 18 : 4), y2: barsH }, s);
			/* the numbers go over that line, with an outline in the colour behind them */
			items.forEach(function (item, i) {
				var num = svg('text', { 'class': 'lad-val lad-num ' + item.row.className, x: item.x.toFixed(1), y: item.y }, s, item.value.toFixed(4));
				num.addEventListener('click', function () { tell(i); });
				item.extra.push(num);
			});

			/* the same steps as changes from step 3, on an axis centred on zero */
			var edge = 62, span = W - edge - 64, zero = edge + span / 2;
			svg('text', { 'class': 'lad-label', x: 0, y: barsH + 20 }, s, 'Change from step 3');
			svg('line', { 'class': 'lad-zero', x1: zero, x2: zero, y1: barsH + 26, y2: H }, s);
			after.forEach(function (row, i) {
				var delta = value(row) - base, w = Math.abs(delta) / 0.06 * span / 2, y = barsH + 30 + i * 24;
				items[first + 1 + i].extra.push(
					svg('text', { 'class': 'lad-label', x: 0, y: y + 12 }, s, scope === 'all' ? 'Step ' + (first + 2 + i) : 'Best'),
					svg('rect', { 'class': delta < 0 ? 'lad-delta lad-delta--down' : 'lad-delta', x: (delta < 0 ? zero - w : zero).toFixed(1), y: y, width: w.toFixed(1), height: 15, rx: 3 }, s),
					svg('text', { 'class': 'lad-val', x: (zero + 8 + (delta < 0 ? 0 : w)).toFixed(1), y: y + 12 }, s, signed(delta))
				);
			});
			plot.classList.add('is-drawn');
			show(building ? shown : rows.length);
		}

		function tell(i) {
			var row = tables[scope][i];
			say.textContent = label(row) + ', ' + value(row).toFixed(4) + '. ' + row.getAttribute('data-say') +
				(backbone === 1 && row.hasAttribute('data-more') ? ' ' + row.getAttribute('data-more') : '');
		}

		function show(n) {
			shown = n;
			items.forEach(function (item, i) {
				item.g.classList.toggle('is-pending', i >= n);
				item.bar.style.transform = i >= n ? 'scaleX(0)' : '';
				item.bar.classList.toggle('is-growing', building && i === n - 1);
				item.extra.forEach(function (el) { el.style.opacity = i >= n ? 0 : ''; });
			});
		}

		var sync = loop(root, function () { return building; }, function (dt) {
			clock += dt;
			if (clock < 1500) { return; }
			clock = 0;
			if (shown >= items.length) { halt(); return; }
			show(shown + 1);
			tell(shown - 1);
		});
		function halt() {
			building = false;
			sync();
			show(items.length);
			build.textContent = 'Build it up';
		}

		build.hidden = ladderStill;
		build.addEventListener('click', function () {
			if (building) { halt(); return; }
			building = true;
			clock = 0;
			build.textContent = 'Show all';
			show(0);
			/* let the empty state paint, so the first bar grows too */
			window.requestAnimationFrame(function () {
				window.requestAnimationFrame(function () { if (building) { show(1); tell(0); sync(); } });
			});
		});
		var bs = all('[data-b]', root), ss = all('[data-scope]', root);
		root.addEventListener('click', function (event) {
			var b = event.target.closest('button');
			if (!b || b === build) { return; }
			if (b.hasAttribute('data-b')) { backbone = num(b, 'b'); pressed(bs, function (x) { return x === b; }); }
			else if (b.hasAttribute('data-scope')) { scope = b.getAttribute('data-scope'); pressed(ss, function (x) { return x === b; }); }
			/* the rare-code table covers the two Llama models only */
			if (scope === 'tail' && backbone === 2) { backbone = 1; pressed(bs, function (x) { return num(x, 'b') === 1; }); }
			bs[2].disabled = scope === 'tail';
			if (building) { halt(); }
			draw();
			tell(scope === 'all' ? 3 : 1);
		});
		atWidth(plot, function (w) { W = w; draw(); });
		tell(3);
	}

	/* ------------------------------------------------------------ thesis, part B: the path budget
	   The scoring is gen/withKG/retrieval_utils.py, _retrieve_weighted: min-max normalise
	   both scores over the candidates, then (1 - alpha) * similarity + alpha * weight. */

	function minMax(values) {
		var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values);
		return values.map(function (v) { return hi - lo < 1e-8 ? 1 : (v - lo) / (hi - lo); });
	}

	function pathBudget(root) {
		var list = root.querySelector('.path-list');
		var say = root.querySelector('.paths-say');
		var slider = root.querySelector('[data-alpha-in]');
		var out = slider.parentNode.querySelector('output');
		var ranks = all('[data-rank]', root);
		var KEEP = 4;
		var items = all('li', list).map(function (el) {
			return { el: el, name: el.querySelector('span').textContent, sim: num(el, 'sim'), w: num(el, 'w'), tag: el.querySelector('b') };
		});
		var sims = minMax(items.map(function (p) { return p.sim; }));
		var weights = minMax(items.map(function (p) { return p.w; }));
		var weighted = true;

		function ranked(alpha) {
			return items.map(function (item, i) { return { item: item, score: (1 - alpha) * sims[i] + alpha * weights[i] }; })
				.sort(function (a, b) { return b.score - a.score; });
		}
		function top(order) { return order.slice(0, KEEP).map(function (r) { return r.item; }); }

		function update() {
			var alpha = weighted ? Number(slider.value) : 0;
			var order = ranked(alpha), kept = top(order), before = top(ranked(0));
			var from = items.map(function (item) { return item.el.getBoundingClientRect().top; });
			order.forEach(function (r, i) {
				list.appendChild(r.item.el);
				r.item.el.classList.toggle('is-in', i < KEEP);
				r.item.el.classList.toggle('is-cut', i === KEEP - 1);
				r.item.tag.textContent = r.item.sim.toFixed(2) + ' · ' + r.item.w.toFixed(1) + ' · ' + r.score.toFixed(3);
			});
			/* FLIP: start each row where it was, then let it slide to where it is */
			if (!reduced) {
				items.forEach(function (item, i) {
					var dy = from[i] - item.el.getBoundingClientRect().top;
					if (dy && item.el.animate) {
						item.el.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
					}
				});
			}
			out.textContent = alpha.toFixed(2);
			slider.setAttribute('aria-valuetext', alpha.toFixed(2));
			slider.disabled = !weighted;
			var came = kept.filter(function (p) { return before.indexOf(p) < 0; });
			var left = before.filter(function (p) { return kept.indexOf(p) < 0; });
			function names(set) { return set.map(function (p) { return p.name; }).join('; '); }
			say.textContent = !weighted ? 'Ranked by similarity alone, the causal path stays out of the prompt.'
				: came.length ? 'Compared with similarity alone, in: ' + names(came) + '. Out: ' + names(left) + '.'
					: 'At this α the prompt gets the same paths as with similarity alone.';
		}

		ranks.forEach(function (b) {
			b.addEventListener('click', function () {
				weighted = b.getAttribute('data-rank') === 'w';
				pressed(ranks, function (x) { return x === b; });
				update();
			});
		});
		slider.addEventListener('input', update);
		update();
	}

	/* ------------------------------------------------------------ INN: loss against sensors
	   Every layout is a dot; picking one shows its sensors and its map where there are any.
	   The sensor axis is logarithmic, so 10 to 16 sensors are not one blob. */

	function sensors(root) {
		var article = root.closest('article'); /* the layouts and series are in Details */
		var stops = all('.inn-stops li', article);
		var plot = root.querySelector('.inn-plot');
		var read = root.querySelector('.inn-read');
		var view = root.querySelector('.inn-view');
		var maps = root.querySelector('.inn-maps');
		var recon = root.querySelector('.inn-recon');
		var img = recon.querySelector('img');
		var grid = root.querySelector('.inn-grid');
		var base = num(stops[0], 'loss');
		var picked = stops.filter(function (stop) { return stop.hasAttribute('data-start'); })[0];
		var cells = [], dots = [];
		for (var i = 0; i < 100; i++) {
			cells.push(svg('rect', { x: i % 10 * 28 + 2, y: Math.floor(i / 10) * 28 + 2, width: 24, height: 24, rx: 5 }, grid));
		}

		/* "20-22 24" -> [20, 21, 22, 24]; sensors are numbered 1 to 100, row by row */
		function expand(text) {
			var out = [];
			(text === 'all' ? '1-100' : text).split(' ').forEach(function (part) {
				var ends = part.split('-').map(Number);
				for (var n = ends[0]; n <= ends[ends.length - 1]; n++) { out.push(n); }
			});
			return out;
		}
		function name(stop) { return stop.textContent.split(':')[0]; }

		function draw(W) {
			var H = 300, L = 46, R = 14, T = 24, B = 38;
			/* room on the left for the names of the three layouts with 10 sensors */
			var small = W < 440, names = small ? 66 : 118;
			function X(n) { return L + names + Math.log(n / 10) / Math.LN10 * (W - L - R - names - 8); }
			function Y(loss) { return H - B - (loss - 0.827) / 0.019 * (H - T - B); }
			plot.textContent = '';
			var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' }, plot);
			svg('title', {}, s, 'Average loss against number of sensors. Every selectable layout is in the list. The faint lines show the random and PCA series, listed there too.');
			svg('text', { 'class': 'rp-title', x: 4, y: 13 }, s, 'average loss (lower is better)');
			[0.83, 0.835, 0.84, 0.845].forEach(function (loss) {
				svg('line', { 'class': 'rp-grid', x1: L, x2: W - R, y1: Y(loss), y2: Y(loss) }, s);
				svg('text', { 'class': 'rp-axis', x: L - 6, y: Y(loss) + 4, 'text-anchor': 'end' }, s, loss.toFixed(3));
			});
			[10, 20, 50, 100].forEach(function (n) {
				svg('text', { 'class': 'rp-axis', x: X(n), y: H - B + 17, 'text-anchor': 'middle' }, s, n);
			});
			svg('text', { 'class': 'rp-title', x: W - R, y: H - 4, 'text-anchor': 'end' }, s, 'sensors (log scale)');
			['random', 'pca'].forEach(function (kind) {
				var points = article.querySelector('[data-series=' + kind + ']').textContent.split(', ').map(function (pair) {
					var p = pair.split(': ').map(Number);
					return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1);
				});
				svg('polyline', { 'class': 'ip-line ip-line--' + kind, points: points.join(' ') }, s);
			});
			var spots = [];
			dots = stops.map(function (stop) {
				var at = { x: X(num(stop, 'n')), y: Y(num(stop, 'loss')) };
				var g = svg('g', { 'class': 'ip-dot' + (stop.hasAttribute('data-on') ? '' : ' is-loss'), transform: 'translate(' + at.x.toFixed(1) + ' ' + at.y.toFixed(1) + ')' }, s);
				spots.push(at);
				svg('circle', { 'class': 'ip-hit', r: 11 }, g);
				svg('circle', { 'class': 'ip-mark', r: 5 }, g);
				if (stop.hasAttribute('data-label')) {
					var label = stop.getAttribute('data-label');
					svg('text', { x: -10, y: label === 'PCA' ? 1 : label === 'k-means' ? 6 : 4, 'text-anchor': 'end' }, g, label.split(small ? ',' : '|')[0]);
				}
				return g;
			});
			/* at 10 sensors two dots are closer than a finger, so a click goes to the nearest dot,
			   or to the dot whose name was clicked */
			s.addEventListener('click', function (event) {
				var words = event.target.closest('.ip-dot text');
				if (words) { pick(stops[dots.indexOf(words.parentNode)]); return; }
				var point = s.createSVGPoint(), best = -1, near = 22;
				point.x = event.clientX;
				point.y = event.clientY;
				point = point.matrixTransform(s.getScreenCTM().inverse());
				spots.forEach(function (at, i) {
					var gap = Math.sqrt(Math.pow(at.x - point.x, 2) + Math.pow(at.y - point.y, 2));
					if (gap <= near) { near = gap; best = i; }
				});
				if (best >= 0) { pick(stops[best]); }
			});
			pick(picked);
		}

		function pick(stop) {
			var file = stop.getAttribute('data-img'), layout = stop.getAttribute('data-on');
			var extra = (num(stop, 'loss') / base - 1) * 100, on = layout ? expand(layout) : [];
			picked = stop;
			dots.forEach(function (dot, i) { dot.classList.toggle('is-sel', stops[i] === stop); });
			read.textContent = '';
			html('strong', '', name(stop), read);
			read.appendChild(document.createTextNode(', loss ' + stop.textContent.split(': ')[1] +
				(extra ? ', +' + extra.toFixed(1) + '% against all 100' : '') +
				(!layout ? '. Loss only: its layout and map are not on this page.' : !file ? '. No map for this one.' : '.')));
			view.hidden = !layout;
			maps.hidden = !file;
			cells.forEach(function (cell, j) { cell.setAttribute('class', on.indexOf(j + 1) < 0 ? '' : 'on'); });
			if (file) {
				img.src = img.src.replace(/[^/]+$/, file + '.webp');
				img.alt = 'Reconstruction: ' + name(stop) + '.';
				recon.querySelector('span').textContent = name(stop);
			}
		}

		function move(by) { pick(stops[(stops.indexOf(picked) + by + stops.length) % stops.length]); }
		plot.addEventListener('keydown', function (event) {
			var by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
			if (by) { event.preventDefault(); move(by); }
		});
		all('[data-step]', root).forEach(function (b) { b.addEventListener('click', function () { move(num(b, 'step')); }); });
		atWidth(plot, draw);
		pick(picked);
	}

	/* ------------------------------------------------------------ fitness app: move the joint
	   calculate_angle and the branches of process_video in src/app.py, ported one for one. */

	function appAngle(a, b, c) {
		var r = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(a[1] - b[1], a[0] - b[0]);
		var deg = Math.abs(r * 180 / Math.PI);
		return deg > 180 ? 360 - deg : deg;
	}

	var cues = {
		pushup: { up: 'Up', down: 'Down', top: 'Extend Arms Fully', bottom: 'Go Lower', margin: 10 },
		squat: { up: 'Stand Up', down: 'Squat Down', top: 'Stand Straighter', bottom: 'Go Deeper', margin: 15 }
	};

	function freshState(ex) {
		return { state: null, reps: 0, hold: 0, feedback: 'Start ' + ex.charAt(0).toUpperCase() + ex.slice(1) };
	}

	function appStep(s, angle, ex, limits) {
		var lim = limits[ex], cue = cues[ex];
		if (ex === 'plank') {
			if (angle > lim.straight - lim.tolerance && angle < lim.straight + lim.tolerance) {
				if (s.state !== 'hold') { s.hold = 0; s.feedback = 'Hold Straight'; }
				s.state = 'hold';
			} else {
				s.state = 'adjust';
				s.feedback = angle < lim.straight - lim.tolerance ? 'Lift Hips' : 'Lower Hips';
				s.hold = 0;
			}
			return;
		}
		if (angle > lim.up) {
			if (s.state === 'down') { s.feedback = cue.up; }
			s.state = 'up';
		} else if (angle < lim.down) {
			if (s.state === 'up') { s.reps++; s.feedback = cue.down; }
			s.state = 'down';
		}
		if (s.state === 'up' && angle < lim.up - 10) { s.feedback = cue.top; }
		else if (s.state === 'down' && angle > lim.down + cue.margin) { s.feedback = cue.bottom; }
	}

	/* the point at distance r1 from p and r2 from q, on the given side of the line p to q */
	function joint(p, q, r1, r2, side) {
		var dx = q[0] - p[0], dy = q[1] - p[1], d = Math.sqrt(dx * dx + dy * dy);
		var a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = side * Math.sqrt(Math.max(0, r1 * r1 - a * a));
		return [p[0] + (a * dx - h * dy) / d, p[1] + (a * dy + h * dx) / d];
	}

	/* a side view with fixed limb lengths, bent to the driving angle; `live` holds the three
	   points the app measures, its middle one is the joint being moved */
	var bodies = {
		pushup: function (deg) {
			var wrist = [226, 186], toe = [40, 182], reach = 88 * Math.sin(deg * Math.PI / 360);
			var shoulder = joint(toe, wrist, 200, reach, -1);
			var elbow = joint(shoulder, wrist, 44, 44, 1);
			var hip = [toe[0] + (shoulder[0] - toe[0]) * 0.56, toe[1] + (shoulder[1] - toe[1]) * 0.56];
			return { live: [shoulder, elbow, wrist], body: [shoulder, hip], leg: [hip, toe], arm: [shoulder, elbow, wrist], from: hip };
		},
		squat: function (deg) {
			var ankle = [224, 186], h = 92 * Math.sin(deg * Math.PI / 360), back = (180 - deg) * 0.0048, lean = (180 - deg) * 0.006;
			var hip = [ankle[0] - h * Math.sin(back), ankle[1] - h * Math.cos(back)];
			var knee = joint(hip, ankle, 46, 46, -1);
			var shoulder = [hip[0] + 54 * Math.sin(lean), hip[1] - 54 * Math.cos(lean)];
			return { live: [hip, knee, ankle], body: [shoulder, hip], leg: [hip, knee, ankle], arm: [shoulder, [shoulder[0] + 18, shoulder[1] + 12], [shoulder[0] + 38, shoulder[1] + 8]], from: hip };
		},
		plank: function (deg) {
			var shoulder = [226, 98], wrist = [230, 186], span2 = 22500 - 21600 * Math.cos(deg * Math.PI / 180);
			var ankle = [shoulder[0] - Math.sqrt(span2 - 84 * 84), 182];
			var hip = joint(shoulder, ankle, 90, 120, -1);
			return { live: [shoulder, hip, ankle], body: [shoulder, hip], leg: [hip, ankle], arm: [shoulder, [228, 142], wrist], from: hip };
		}
	};
	var moves = {
		pushup: { name: 'Elbow angle', min: 60, max: 175, start: 165, demo: [165, 80, 165, 100, 165, 80, 165] },
		squat: { name: 'Knee angle', min: 60, max: 178, start: 175, demo: [175, 80, 175, 110, 175, 80, 175] },
		plank: { name: 'Hip angle', min: 135, max: 180, start: 160, demo: [160, 138, 160, 179, 160] }
	};

	function pose(root) {
		var limits = JSON.parse(root.getAttribute('data-thresholds'));
		var stage = root.querySelector('.pose-svg');
		var slider = root.querySelector('[data-angle]');
		var out = slider.parentNode.querySelector('output');
		var demo = root.querySelector('[data-demo]');
		var status = root.querySelector('.pose-status');
		var tabs = all('[data-ex]', root);
		var ex = 'pushup', state = null, value = 0, playing = false, target = 0, rest = 0, spoken = '';

		svg('line', { 'class': 'ps-floor', x1: 6, x2: 314, y1: 192, y2: 192 }, stage);
		var far = svg('g', { 'class': 'ps-far', transform: 'translate(-8 -3)' }, stage);
		var near = svg('g', { 'class': 'ps-near' }, stage);
		var line = {};
		['leg', 'arm'].forEach(function (part) { line['far-' + part] = svg('polyline', { 'class': 'ps-limb' }, far); });
		['body', 'leg', 'arm'].forEach(function (part) { line[part] = svg('polyline', { 'class': 'ps-limb ps-limb--near' }, near); });
		var head = svg('circle', { 'class': 'ps-head', r: 11 }, stage);
		var dots = [0, 1, 2].map(function (i) { return svg('circle', { 'class': i === 1 ? 'ps-joint ps-joint--live' : 'ps-joint', r: i === 1 ? 6 : 4 }, stage); });
		var angleText = svg('text', { 'class': 'ps-angle', 'text-anchor': 'middle' }, stage);
		var box = svg('rect', { 'class': 'ps-box', x: 6, y: 6, width: 186, height: 52, rx: 8 }, stage);
		svg('text', { 'class': 'ps-lab', x: 16, y: 22 }, stage, 'REPS');
		svg('text', { 'class': 'ps-lab', x: 70, y: 22 }, stage, 'FEEDBACK');
		var reps = svg('text', { 'class': 'ps-reps', x: 16, y: 49 }, stage);
		var feedback = svg('text', { 'class': 'ps-fb', x: 70, y: 44 }, stage);
		var timer = svg('text', { 'class': 'ps-lab', x: 16, y: 68 }, stage);
		var bar = svg('g', {}, stage);
		svg('rect', { 'class': 'ps-prog', x: 296, y: 64, width: 14, height: 110, rx: 4 }, bar);
		var fill = svg('rect', { 'class': 'ps-prog-fill', x: 296, width: 14, rx: 4 }, bar);
		var percent = svg('text', { 'class': 'ps-lab', x: 303, y: 56, 'text-anchor': 'middle' }, bar);
		var handle = svg('circle', { 'class': 'ps-handle', r: 28 }, stage);

		function points(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }

		function readout() {
			reps.textContent = state.reps;
			feedback.textContent = state.feedback;
			timer.textContent = ex === 'plank' ? 'TIMER  ' + Math.floor(state.hold) + 's' : '';
		}

		/* one call is one video frame: draw the pose, measure it as the app does, step the machine */
		function frame(deg) {
			value = clamp(deg, moves[ex].min, moves[ex].max);
			var b = bodies[ex](value);
			var angle = Math.round(appAngle(b.live[0], b.live[1], b.live[2]) * 1e6) / 1e6;
			appStep(state, angle, ex, limits);

			line.body.setAttribute('points', points(b.body));
			['leg', 'arm'].forEach(function (part) {
				line[part].setAttribute('points', points(b[part]));
				line['far-' + part].setAttribute('points', points(b[part]));
			});
			var s = b.body[0], vx = s[0] - b.from[0], vy = s[1] - b.from[1], len = Math.sqrt(vx * vx + vy * vy);
			head.setAttribute('cx', (s[0] + vx / len * 20).toFixed(1));
			head.setAttribute('cy', (s[1] + vy / len * 20).toFixed(1));
			dots.forEach(function (dot, i) { dot.setAttribute('cx', b.live[i][0].toFixed(1)); dot.setAttribute('cy', b.live[i][1].toFixed(1)); });
			var j = b.live[1];
			handle.setAttribute('cx', j[0].toFixed(1));
			handle.setAttribute('cy', j[1].toFixed(1));
			/* the label stays clear of the body: in front of the hand, behind the shin, above the hip */
			angleText.setAttribute('x', (ex === 'pushup' ? b.live[2][0] + 28 : ex === 'squat' ? b.live[2][0] - 34 : j[0]).toFixed(1));
			angleText.setAttribute('y', (ex === 'pushup' ? Math.max(j[1], b.live[0][1] + 30) + 5 : ex === 'squat' ? 184 : j[1] - 25).toFixed(1));
			angleText.textContent = Math.floor(angle) + '°';

			bar.style.display = ex === 'plank' ? 'none' : '';
			box.setAttribute('height', ex === 'plank' ? 70 : 52);
			if (ex !== 'plank') {
				var lim = limits[ex], done = clamp((lim.up - angle) / (lim.up - lim.down), 0, 1);
				fill.setAttribute('y', (174 - done * 110).toFixed(1));
				fill.setAttribute('height', (done * 110).toFixed(1));
				percent.textContent = Math.floor(done * 100) + '%';
			}
			readout();
			slider.value = Math.round(value);
			out.textContent = Math.round(value) + '°';
			slider.setAttribute('aria-valuetext', Math.round(value) + ' degrees');
			/* read out a new cue or a counted rep, never every degree */
			var text = state.feedback + (ex === 'plank' ? '' : ', ' + state.reps + (state.reps === 1 ? ' rep' : ' reps'));
			if (text !== spoken) { spoken = text; if (!playing) { status.textContent = text; } }
		}

		function reset() { state = freshState(ex); frame(value); }

		function choose(name) {
			halt();
			ex = name;
			var m = moves[ex];
			pressed(tabs, function (b) { return b.getAttribute('data-ex') === ex; });
			root.querySelector('.pose-joint').textContent = m.name;
			slider.min = m.min;
			slider.max = m.max;
			value = m.start;
			target = 0;
			reset();
			sync();
		}

		var sync = loop(root, function () { return playing || (ex === 'plank' && state && state.state === 'hold'); }, function (dt) {
			if (state.state === 'hold') { state.hold += dt / 1000; readout(); }
			if (!playing) { sync(); return; }
			if (rest > 0) { rest -= dt; return; }
			var goal = moves[ex].demo[target], step = dt * 0.09, gap = goal - value;
			if (Math.abs(gap) > step) { frame(value + (gap > 0 ? step : -step)); return; }
			frame(goal);
			rest = ex === 'plank' ? 1800 : 450;
			target++;
			if (target >= moves[ex].demo.length) { halt(); }
		});
		function halt() {
			playing = false;
			if (!poseStill) { demo.textContent = 'Auto demo'; }
			if (state) { status.textContent = spoken; sync(); }
		}

		demo.textContent = poseStill ? 'Next pose' : 'Auto demo';
		demo.addEventListener('click', function () {
			if (poseStill) {
				target = (target + 1) % moves[ex].demo.length;
				frame(moves[ex].demo[target]);
				sync();
				return;
			}
			if (playing) { halt(); return; }
			target = 0;
			rest = 0;
			reset();
			playing = true;
			demo.textContent = 'Stop demo';
			sync();
		});
		root.querySelector('[data-reset]').addEventListener('click', function () { halt(); reset(); sync(); });
		tabs.forEach(function (b) { b.addEventListener('click', function () { choose(b.getAttribute('data-ex')); }); });
		slider.addEventListener('input', function () {
			var to = Number(slider.value);
			halt();
			frame(to);
			sync();
		});

		/* dragging the joint down bends it, up straightens it */
		var grab = null;
		handle.addEventListener('pointerdown', function (event) {
			halt();
			grab = { y: event.clientY, value: value, scale: 320 / stage.getBoundingClientRect().width };
			handle.setPointerCapture(event.pointerId);
			event.preventDefault();
		});
		handle.addEventListener('pointermove', function (event) {
			if (grab) { frame(grab.value - (event.clientY - grab.y) * grab.scale * 1.5); sync(); }
		});
		['pointerup', 'pointercancel'].forEach(function (type) { handle.addEventListener(type, function () { grab = null; }); });

		choose('pushup');

		if (perf) {
			/* the three sequences of the test plan, one degree at a time */
			window.__poseTest = function () {
				return [[160, 80, 160], [160, 100, 160], [140, 80, 140]].map(function (turns) {
					var s = freshState('pushup'), a = turns[0], seen = [];
					turns.forEach(function (to) {
						for (;;) {
							appStep(s, a, 'pushup', limits);
							if (seen[seen.length - 1] !== s.feedback) { seen.push(s.feedback); }
							if (a === to) { break; }
							a += a < to ? 1 : -1;
						}
					});
					return { turns: turns.join(' > '), reps: s.reps, cues: seen };
				});
			};
		}
	}

	/* ------------------------------------------------------------ start
	   What changes the height of the page happens now; the rest when it is needed. */

	if (poseStill) { all('[data-still]').forEach(function (how) { how.textContent = how.getAttribute('data-still'); }); }

	var widgets = { '[data-rag-chart]': ragChart, '[data-fab]': traces, '[data-race]': race, '[data-ladder]': ladder, '[data-paths]': pathBudget, '[data-inn]': sensors, '[data-pose]': pose };
	var setups = new Map();

	Object.keys(widgets).forEach(function (selector) {
		all(selector).forEach(function (root) {
			setups.set(root, widgets[selector]);
			all('[hidden]', root).forEach(function (el) {
				if (!el.classList.contains('race-cold-note')) { el.hidden = false; }
			});
			all('.details--table', root.closest('article')).forEach(function (details) { details.open = false; });
			all('.trace-more', root).forEach(function (more) {
				all('.trace', more).forEach(function (trace) { more.parentNode.appendChild(trace); });
				more.parentNode.removeChild(more);
			});
		});
	});

	var near = new IntersectionObserver(function (entries) {
		entries.forEach(function (entry) {
			if (!entry.isIntersecting) { return; }
			near.unobserve(entry.target);
			setups.get(entry.target)(entry.target);
		});
	}, { rootMargin: '600px' });
	setups.forEach(function (setup, root) { near.observe(root); });

	/* on paper every "more" is open */
	var closed = [];
	window.addEventListener('beforeprint', function () {
		closed = all('details:not([open])');
		closed.forEach(function (d) { d.open = true; });
	});
	window.addEventListener('afterprint', function () {
		closed.forEach(function (d) { d.open = false; });
		closed = [];
	});
}());
