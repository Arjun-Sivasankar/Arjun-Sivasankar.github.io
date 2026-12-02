/* Step-by-step scenes. Every word is in the HTML: this only shows the parts that fit the
   chosen state and marks the current step. Without it, all the steps of the first state
   show. Nothing plays by itself or holds the scroll. */
(function () {
	'use strict';

	function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

	/* show the parts that fit the state, and press its mode button */
	function show(root, state) {
		all('[data-when]', root).forEach(function (el) {
			el.hidden = !el.getAttribute('data-when').split(' ').every(function (word) { return state.indexOf(word) >= 0; });
		});
		all('[data-mode]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(state.indexOf(b.getAttribute('data-mode')) >= 0)); });
	}

	/* steps count from 0; render(step) updates the scene's own parts first, so the caption
	   can repeat whatever the current step now says (data-say: a shorter way to say a list) */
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
			say.textContent = 'Step ' + (at + 1) + ' of ' + steps.length + '. ' + all('h4, p, li, [data-say]', steps[at])
				.filter(function (el) { return !el.closest('[hidden]') && !el.parentNode.closest('[data-say]'); })
				.map(function (el) { return (el.getAttribute('data-say') || el.textContent).trim().replace(/([^.!?:])$/, '$1.'); })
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

	/* The conversational agent: Voice or Chat, with or without a failed rule-based check. A failed check
	   ends at clinician review, and says nothing about what the patient got. */
	function assistant(root) {
		var mode = 'voice';
		var fail = false;
		var scene = setupScene(root, function () {
			show(root, [mode, fail ? 'fail' : 'pass']);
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

	/* Live transcription: pressing Streaming or Chunked plays the words once, in the same time for
	   both. Any step or mode change finishes them. Reduced motion shows them at once. */
	function transcription(root) {
		var mode = 'stream';
		var timers = [];
		var scene = setupScene(root, function () {
			timers.forEach(function (timer) { window.clearTimeout(timer); });
			timers = [];
			all('.off', root).forEach(function (word) { word.classList.remove('off'); });
			show(root, [mode]);
		});
		root.addEventListener('click', function (event) {
			var b = event.target.closest('[data-mode]');
			if (!b) { return; }
			mode = b.getAttribute('data-mode');
			scene.go(0);
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
			all('.words:not([hidden]) span', root).forEach(function (word, i, words) {
				word.classList.add('off');
				timers.push(window.setTimeout(function () { word.classList.remove('off'); }, 4050 * (i + 1) / words.length));
			});
		});
		scene.go(0);
	}

	all('[data-scene="assistant"]').forEach(assistant);
	all('[data-scene="transcription"]').forEach(transcription);
}());
