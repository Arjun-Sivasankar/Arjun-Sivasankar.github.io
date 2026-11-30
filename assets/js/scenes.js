/* Step-by-step scenes. Every word is in the HTML: this only shows the parts that fit the
   chosen state and marks the current step. Without it, all the steps of the first state
   show. Nothing plays by itself or holds the scroll. */
(function () {
	'use strict';

	function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

	/* steps count from 0; render(step) updates the scene's own parts first, so the caption
	   can repeat whatever the current step now says */
	function setupScene(root, render) {
		var steps = all('.step', root);
		var say = root.querySelector('.scene-say');
		var moves = all('[data-move]', root);
		var at = 0;

		function go(step) {
			at = Math.max(0, Math.min(steps.length - 1, step));
			render(at);
			steps.forEach(function (el, i) {
				el.classList.toggle('is-on', i === at);
				if (i === at) { el.setAttribute('aria-current', 'step'); } else { el.removeAttribute('aria-current'); }
			});
			moves.forEach(function (b) {
				b.setAttribute('aria-disabled', String(at === (b.getAttribute('data-move') < 0 ? 0 : steps.length - 1)));
			});
			say.textContent = 'Step ' + (at + 1) + ' of ' + steps.length + '. ' + all('h4, p, li', steps[at])
				.filter(function (el) { return !el.closest('[hidden]'); })
				.map(function (el) { return el.textContent.trim().replace(/([^.!?])$/, '$1.'); })
				.join(' ');
		}

		moves.forEach(function (b) {
			b.addEventListener('click', function () {
				if (b.getAttribute('aria-disabled') !== 'true') { go(at + Number(b.getAttribute('data-move'))); }
			});
		});
		all('.scene-controls, .scene-nav', root).forEach(function (el) { el.hidden = false; });
		root.classList.add('is-ready');
		return { go: go };
	}

	/* SuperDoc: Voice or Chat, with or without a failed rule-based check. A failed check
	   ends at clinician review, and says nothing about what the patient got. */
	function superDoc(root) {
		var mode = 'voice';
		var fail = false;
		var scene = setupScene(root, function () {
			var state = [mode, fail ? 'fail' : 'pass'];
			all('[data-when]', root).forEach(function (el) {
				el.hidden = !el.getAttribute('data-when').split(' ').every(function (word) { return state.indexOf(word) >= 0; });
			});
			all('[data-mode]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode)); });
			root.querySelector('[data-fail]').setAttribute('aria-pressed', String(fail));
			root.classList.toggle('is-review', fail);
		});
		root.addEventListener('click', function (event) {
			var b = event.target.closest('[data-mode], [data-fail]');
			if (!b) { return; }
			if (b.hasAttribute('data-fail')) { fail = !fail; scene.go(fail ? 2 : 0); }
			else { mode = b.getAttribute('data-mode'); scene.go(0); }
		});
		scene.go(0);
	}

	all('[data-scene="superdoc"]').forEach(superDoc);
}());
