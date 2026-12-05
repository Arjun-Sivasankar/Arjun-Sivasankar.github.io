/* One project at a time. A card opens its project as its own view: everything else on the
   page steps aside, Back returns to the cards, and a bar links the previous and next project.
   Also the card filters and the light and dark switch. Without this file the page is one
   long page with every project open. */
(function () {
	'use strict';
	var D = document, root = D.documentElement, main = D.querySelector('main');
	function all(selector, scope) { return [].slice.call((scope || D).querySelectorAll(selector)); }
	function el(tag, cls, html) { var e = D.createElement(tag); e.className = cls; if (html) { e.innerHTML = html; } return e; }

	var header = D.querySelector('header.nav');
	if (header && window.ResizeObserver) {
		new ResizeObserver(function () { window.requestAnimationFrame(function () { root.style.setProperty('--nav-h', header.offsetHeight + 'px'); }); }).observe(header);
	}

	/* ------------------------------------------------------------ light and dark */
	var toggle = D.querySelector('.theme-toggle');
	function paint() {
		var light = root.getAttribute('data-theme') === 'light';
		var meta = D.querySelector('meta[name="theme-color"]');
		if (meta) { meta.content = light ? '#f6f3ec' : '#0a0908'; }
		if (toggle) { toggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode'); }
	}
	if (toggle) {
		toggle.hidden = false;
		toggle.addEventListener('click', function () {
			var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
			root.setAttribute('data-theme', next);
			try { localStorage.setItem('theme', next); } catch (e) {}
			paint();
		});
	}
	paint();

	/* ------------------------------------------------------------ card filters */
	var filters = D.querySelector('.filters');
	if (filters) {
		filters.hidden = false;
		filters.addEventListener('click', function (e) {
			var b = e.target.closest('[data-filter]');
			if (!b) { return; }
			var group = b.getAttribute('data-filter');
			all('[data-filter]', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
			all('.index-grid li[data-group]').forEach(function (li) { li.hidden = !!group && li.getAttribute('data-group') !== group; });
		});
	}

	/* ------------------------------------------------------------ views */
	var cards = all('.index-grid a[data-project]').filter(function (a) { return a.getAttribute('href').charAt(0) === '#'; });
	if (!cards.length || !main || root.classList.contains('all-open')) { return; } /* ?all: one long page */
	var ids = cards.map(function (a) { return a.dataset.project; });
	var names = cards.map(function (a) { return a.querySelector('strong').textContent; });
	var at = -1, homeY = -1, first = true;

	var bar = el('nav', 'project-bar', '<a class="pb-back" href="#index"><span aria-hidden="true">←</span> All projects</a><span class="pb-at"></span><span class="pb-step"><a class="pb-prev"><span aria-hidden="true">←</span> <span class="pb-name"></span></a><a class="pb-next"><span class="pb-name"></span> <span aria-hidden="true">→</span></a></span>');
	bar.setAttribute('aria-label', 'Projects');
	bar.hidden = true;
	main.appendChild(bar);
	var back = bar.firstChild, where = bar.children[1], prev = bar.querySelector('.pb-prev'), next = bar.querySelector('.pb-next');

	function link(a, i) {
		if (i < 0 || i >= ids.length) { if (D.activeElement === a) { back.focus(); } a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.querySelector('.pb-name').textContent = ''; a.removeAttribute('aria-label'); return; }
		a.href = '#' + ids[i];
		a.removeAttribute('aria-disabled');
		a.querySelector('.pb-name').textContent = names[i];
		a.setAttribute('aria-label', (i < at ? 'Previous: ' : 'Next: ') + names[i]);
	}

	/* the element a hash names, and the project it belongs to (-1: a part of the front page) */
	function find(hash) {
		var t = null;
		try { t = hash.length > 1 ? D.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch (e) {}
		var p = t && t.closest('.case, .card');
		return { t: t, i: p ? ids.indexOf(p.id) : -1 };
	}

	function show(i, t, keepFocus) {
		var was = at;
		at = i;
		all('.is-open').forEach(function (e) { e.classList.remove('is-open'); });
		root.classList.toggle('view-project', i >= 0);
		bar.hidden = i < 0;
		if (i >= 0) {
			var p = D.getElementById(ids[i]);
			for (var e = p; e && e !== main; e = e.parentElement) { if (e.matches('.case, .card, .card-grid, .card-strip, .chapter')) { e.classList.add('is-open'); } }
			link(prev, i - 1); link(next, i + 1);
			where.innerHTML = '<span class="pb-title"></span>' + (i + 1) + ' of ' + ids.length;
			where.firstChild.textContent = names[i] + ', ';
			D.title = names[i] + ' · Arjun Sivasankar';
		} else {
			D.title = title;
		}
		/* everything that measures the page measures it again */
		window.dispatchEvent(new Event('resize'));
		window.dispatchEvent(new Event('viewchange'));
		if (t) { for (var d = t.closest('details'); d; d = d.parentElement.closest('details')) { d.open = true; } }
		if (i >= 0) {
			/* a project that leaves the screen half empty shows its details at once */
			var more = D.getElementById(ids[i]).querySelector('details[data-project-details]');
			if (more && !more.open && !more._seen && root.scrollHeight <= window.innerHeight + 4 && window.innerWidth >= 900) { more.open = true; window.dispatchEvent(new Event('resize')); }
			if (more) { more._seen = true; }
			var head = D.getElementById(ids[i]).querySelector('h3');
			if (t && t.id !== ids[i]) { t.scrollIntoView({ behavior: 'instant' }); } else { toTop(); if (first) { window.addEventListener('load', function () { if (at === i) { toTop(); } }); } }
			if (head && !keepFocus && !first) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
		} else if (t && t.id !== 'index' || was < 0) {
			if (t) { t.scrollIntoView({ behavior: first || was >= 0 ? 'instant' : 'smooth' }); }
		} else {
			/* back from a project: the cards are where they were, and its card has the focus */
			var card = cards[was];
			if (homeY >= 0) { window.scrollTo({ top: homeY, behavior: 'instant' }); } else { D.getElementById('index').scrollIntoView({ behavior: 'instant' }); }
			if (card && !first) {
				card.focus({ preventScroll: true });
				var r = card.getBoundingClientRect();
				if (r.top < 0 || r.bottom > window.innerHeight) { card.scrollIntoView({ behavior: 'instant', block: 'center' }); }
			}
		}
		first = false;
	}

	var title = D.title;
	function toTop() { window.scrollTo({ top: 0, behavior: 'instant' }); }
	function route(keepFocus) {
		var f = find(location.hash);
		var go = function () { show(f.i, f.t, keepFocus); };
		var motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (D.startViewTransition && motion && !first && (f.i >= 0 || at >= 0) && f.i !== at) { D.startViewTransition(go); } else { go(); }
	}

	/* remember where the cards were before a project opens */
	D.addEventListener('click', function (e) {
		var a = e.target.closest('a[href^="#"]');
		if (a && at < 0) { homeY = window.scrollY; }
	}, true);
	window.addEventListener('hashchange', function () { route(D.activeElement === prev || D.activeElement === next); });
	[prev, next].forEach(function (a) { a.addEventListener('click', function () { setTimeout(function () { if (a.hasAttribute('href')) { a.focus({ preventScroll: true }); } }); }); });
	/* "Skip to content" inside a project goes to the top of that project, not to the front page */
	var skip = D.querySelector('a.skip');
	if (skip) { skip.addEventListener('click', function (e) { if (at >= 0) { e.preventDefault(); main.focus({ preventScroll: true }); toTop(); } }); }
	if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }

	/* arrow keys step through the projects, Escape goes back to the cards */
	var down = null;
	D.addEventListener('pointerdown', function (e) { down = e.target; });
	D.addEventListener('keydown', function (e) {
		var step = { ArrowLeft: -1, ArrowRight: 1, Escape: 0 }[e.key], t = e.target;
		if (step === undefined || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || at < 0 || D.querySelector('dialog[open]')) { return; }
		if (t !== D.body && t !== main && !bar.contains(t) && !(t.tagName === 'H3' && t.tabIndex === -1)) { return; }
		/* a clicked sideways scroller keeps the keys */
		for (var n = down; step && n && n !== D.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) { return; } }
		var a = step < 0 ? prev : step > 0 ? next : back;
		if (a.hasAttribute('href')) { e.preventDefault(); a.click(); }
	});

	route();
}());
