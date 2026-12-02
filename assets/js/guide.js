/* Project bar, rail, list and arrow keys. None of it exists without JavaScript. */
(function () {
	'use strict';
	var D = document, root = D.documentElement, main = D.querySelector('main');
	var cards = [].slice.call(D.querySelectorAll('.index-grid a[data-project]'));
	var nav = D.querySelector('header.nav');
	if (!cards.length || !main || !window.__watchLine || !window.__withBack) { return; }

	function el(tag, cls, html) { var e = D.createElement(tag); e.className = cls; if (html) { e.innerHTML = html; } return e; }
	var ids = cards.map(function (a) { return a.dataset.project; });
	var names = cards.map(function (a) { return a.querySelector('strong').textContent; });
	var at = -1;

	if (nav && window.ResizeObserver) {
		new ResizeObserver(function () { root.style.setProperty('--nav-h', nav.offsetHeight + 'px'); }).observe(nav);
	}

	var bar = el('nav', 'project-bar', '<a class="pb-prev"><span aria-hidden="true">←</span> <span class="pb-name"></span></a><button class="pb-list" type="button" aria-haspopup="dialog"></button><a class="pb-next"><span class="pb-name"></span> <span aria-hidden="true">→</span></a>');
	bar.setAttribute('aria-label', 'Projects');
	bar.hidden = true;
	var rail = el('nav', 'project-rail');
	rail.setAttribute('aria-label', 'Project rail');
	ids.forEach(function (id, i) { rail.appendChild(el('a', '', '<span>' + names[i] + '</span>')).href = '#' + id; });
	var list = el('dialog', 'project-list', '<button class="pl-close" type="button">Close</button>');
	list.id = 'project-list';
	list.setAttribute('aria-label', 'All projects');
	list.appendChild(D.querySelector('.index-grid').cloneNode(true));
	main.appendChild(bar); main.appendChild(rail); main.appendChild(list);
	var prev = bar.firstChild, next = bar.lastChild, mid = bar.children[1];

	function link(a, i) {
		if (i < 0 || i >= ids.length) { if (D.activeElement === a) { mid.focus(); } a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.querySelector('.pb-name').textContent = ''; a.removeAttribute('aria-label'); return; }
		a.href = '#' + ids[i];
		a.removeAttribute('aria-disabled');
		a.querySelector('.pb-name').textContent = names[i];
		a.setAttribute('aria-label', (i < at ? 'Previous: ' : 'Next: ') + names[i]);
	}
	function show(i) {
		at = i;
		bar.hidden = i < 0;
		root.classList.toggle('in-project', i >= 0);
		[].forEach.call(rail.children, function (a, n) { if (n === i) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); } });
		if (i < 0) { return; }
		link(prev, i - 1); link(next, i + 1);
		mid.textContent = names[i] + ', ' + (i + 1) + ' of ' + ids.length;
	}
	/* the last project reached stays current */
	var stops = ids.map(function (id) { return D.getElementById(id); });
	window.__watchLine([D.getElementById('index')].concat(stops, D.getElementById('about')), function (e) { show(stops.indexOf(e)); });

	var pick = null;
	function sync() { (window.__syncs || []).forEach(function (fn) { fn(); }); }
	var win = window.__withBack(list, function () { list.showModal(); sync(); }, function () {
		if (list.open) { list.close(); }
		sync();
		var p = pick;
		pick = null;
		setTimeout(function () { if (p) { history.pushState(null, '', '#' + p); D.getElementById(p).scrollIntoView(); } else { mid.focus(); } }, 30);
	});
	mid.addEventListener('click', win.open);
	[prev, next].forEach(function (a) { a.addEventListener('click', function () { if (D.activeElement === a) { setTimeout(function () { a.focus({ preventScroll: true }); }); } }); });
	list.addEventListener('click', function (e) {
		var a = e.target.closest('a[data-project]');
		if (a) { e.preventDefault(); pick = a.dataset.project; }
		if (a || e.target === list || e.target.className === 'pl-close') { win.close(); }
	});

	/* arrow keys */
	var down = null;
	D.addEventListener('pointerdown', function (e) { down = e.target; });
	D.addEventListener('keydown', function (e) {
		var step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], t = e.target;
		if (!step || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || bar.hidden || D.querySelector('dialog[open]') || D.body.classList.contains('intro-running')) { return; }
		if (t !== D.body && t !== main && !bar.contains(t) && !rail.contains(t)) { return; }
		/* a clicked sideways scroller keeps the keys */
		for (var n = down; n && n !== D.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) { return; } }
		var a = step < 0 ? prev : next;
		if (a.hasAttribute('href')) { e.preventDefault(); a.click(); }
	});

	/* a link into a closed Details opens it */
	function openFor(hash) {
		var t = hash.length > 1 && D.getElementById(decodeURIComponent(hash.slice(1)));
		if (!t || !t.closest('details:not([open])')) { return; }
		for (var d = t.closest('details'); d; d = d.parentElement.closest('details')) { d.open = true; }
		t.scrollIntoView();
	}
	openFor(location.hash);
	window.addEventListener('hashchange', function () { openFor(location.hash); });
}());
