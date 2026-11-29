# arjun-sivasankar.github.io

Personal site of **Arjun Sivasankar**, AI Engineer: <https://arjun-sivasankar.github.io/>

A projects-first showcase, not a copy of the CV. Plain HTML, one stylesheet, two scripts. No framework, no build step, no package manager, no third-party requests. GitHub Pages serves the repository root directly.

## What is on the page

1. **Intro and hero**: a short portrait reel plays full screen once per browser session (skippable, never under reduced motion), then hands over to the hero, where the same reel sits in a studio-grey spotlight. Once the reel has played, a dashed boundary is drawn round the headline and the portrait: amber particles (data) drift inside it and cannot cross, slate particles drift outside and route round the cursor. After about 8 seconds the field slows to a still frame.
2. **Bridge and project index**: one sentence, then a link to every featured project, grouped by chapter.
3. **Chapter 1, in the clinic** (`#work`): SuperDoc, MedScribe, DocScan and the private retrieval, then cards for Frontline and the avatar prototypes. Company work, so it is described and diagrammed, never shown: no Docs4D code or data is in this repository. The products were piloted. A caption says no more than what Arjun has confirmed: if a detail (an order of steps, what a switch used to do) is not confirmed, the drawing stays neutral or is labelled illustrative.
4. **Chapter 2, research** (`#research`): the Master's thesis, the INN sensor project, and a card for the access-interval paper.
5. **Chapter 3, open source** (`#open`): VoiceAgent, clinical-rag-eval, fhir-agent-bench, and two pull requests (the badge says what their state is, checked with `gh pr view`).
6. **Chapter 4, side builds** (`#side`): the fitness app, then cards for CardioMetabolic-Agents and earlier work at Vodafone (generic schematics).
7. **About** (`#about`, with `#path`, `#stack`, `#education`): the five roles on one rail with the projects each led to, the stack as six layers with the projects that use them, and the credentials. The long versions, and the stack drawing, are in `<details>`.

Every featured project reads in the same order, in the markup and on every screen: title, one true thing worth repeating (`.hook`), a one-line instruction, the interactive, then at most three points, more detail in `<details>` and the links. In a half-width block that is `.case-intro`, the `<figure>`, `.case-more`; in a full-width block it is `.case-intro`, `.case-body`, `.case-foot`. The notes a reader needs to judge a result (what is simulated, illustrative, not tested or not a fair comparison) stay outside the `<details>`. A "twin" link joins a private system and a public project about the same idea. The public code is separate: never write that one became, came from or is a copy of the other.

**Diagrams** (`site.js`). Inline SVG: an amber packet travels the real pipeline, each stage lights up as it arrives, and a caption narrates it. Chevrons show the direction even when nothing moves, and they run only while on screen. Each has **Pause** and **Next stage** (clicking a node does the same), and some have one switch: **Voice / Chat** and **Fail a check** on SuperDoc, **Streaming / Chunked** on MedScribe, and **Batched reranker** on the private retrieval (its slow pace is illustrative, and says so). The thesis, INN and VoiceAgent pipelines sit inside a `<details>`. DocScan, CardioMetabolic-Agents and the Vodafone schematics are still drawings, not diagrams. Below 600 px each switches to a narrower layout so its labels stay at least 12 px. The SuperDoc film is a plain link to the mp4; the script opens it in a dialog instead.

**Showcase widgets** (`showcase.js`). Each reads its numbers from the page:

| Widget | Project | What it shows |
| --- | --- | --- |
| `[data-ladder]` | Thesis | Micro-F1 step by step for three backbones, with the change from step 3 on its own zero-centred axis. The rare-code view covers the two Llama models |
| `[data-paths]` | Thesis | Which graph paths reach the prompt. The formula, the relation weights and α are the thesis code's; the paths and similarities are illustrative and labelled so |
| `[data-inn]` | INN | Loss against number of sensors for eleven layouts, over the report's random and PCA series, which the script reads from the list under the plot (`[data-series]`). A click picks the nearest dot, or the one whose name was clicked. Picking a dot shows its sensor grid and its reconstruction where there are any; random and PCA show the loss only |
| `[data-race]` | VoiceAgent | Time to first audio for five text-to-speech configurations, in real time, with the run counts beside it. No audio is played |
| `[data-rag-chart]` | clinical-rag-eval | Recall against p95 latency, at k = 1, 5 and 10, chunks or whole abstracts, with a takeaway for each k (`data-k1`, `data-k5`, `data-k10` on `.rag-take`) |
| `[data-fab]` | fhir-agent-bench | Opens on a scripted mistake (a lookup before a refusal) and its score. **See the correct run**, or step through six gold traces; two questions also have scripted mistakes. The error reply and its audit line are copied from a run of the public server |
| `[data-pose]` | Fitness app | The app's angle maths and state machine on a drawn figure |

**The thread.** From 900 px wide, one amber line leaves the hero boundary at its port and runs down the left gutter to the contact button, with a stub to each chapter label (which lights as the line reaches it) and a branch to the path rail and the stack rail. It is drawn by the scroll position, and its head and the stack packet sit on one line at 58% of the viewport. The path rail is horizontal from 900 px, so it fills once when that line reaches it; on phones it is vertical and fills as you read. Below 900 px a small tick on the left edge shows the reading position instead.

**Scroll work** uses native scroll-driven animations (`animation-timeline`) where the browser has them, so no scroll listener is registered; elsewhere one passive listener with one rAF-throttled update does the same. Under reduced motion the full-screen intro is skipped but the hero portrait still plays once (it is short and muted), the thread is simply drawn, the hero boundary is one still frame, and the diagrams' packets keep moving with a Pause button while the dash flow and the blinking dot stop (a single constant, `REDUCED_STARTS_PAUSED` in `site.js`, starts the diagrams paused instead). MedScribe's words still appear one at a time (or in chunks), because that is what the switch teaches; Pause shows them all. The showcase widgets start nothing by themselves in any mode. Under reduced motion the race and **Build it up** still run when pressed, because the wait is the point, and **Stop** or **Show all** ends them; the decorative waves stay still. The fitness figure does not animate: its button becomes **Next pose**. Each has its own switch at the top of `showcase.js`: `raceStill`, `ladderStill`, `poseStill`.

**Test flags.** `?noscrolltl` forces the scroll fallback in a browser that has scroll timelines. `?perf` records the cost of every animation loop in `window.__motion` (`{ n, sum, max }` in ms for `diagrams`, `showcase`, `perimeter` and, in the fallback, `scroll`), and adds `window.__poseTest()`, which runs three angle sequences through the fitness state machine (expected repetitions: 1, 0, 0).

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | The whole page: the diagram SVGs, the data tables and traces |
| `assets/css/site.css` | All styling, including print and reduced-motion rules |
| `assets/js/site.js` | Progressive enhancement: intro, hero reel and boundary, diagrams and their controls, the thread, current-section marker, path and stack rails, film dialog |
| `assets/js/showcase.js` | The project interactives. Space is kept for them at once; each is set up when it comes within 600 px of the screen |
| `assets/fonts/` | Schibsted Grotesk, self-hosted (no Google Fonts request, which matters under GDPR) |
| `assets/video/reel.mp4` | The portrait reel |
| `assets/video/superdoc-film.mp4` | The 40 s SuperDoc film, opened from its case study |
| `assets/cv/` | The CV behind the Download CV links (built from the current baseline, phone number left out) |
| `assets/img/` | Reel poster, SuperDoc film poster (fetched only when the film is about to open) and thumbnail, social card, touch icon |
| `assets/img/inn/` | Conductivity maps from the INN project report (image set 1), cropped to the map. Only the two visible ones load; the others load when their dot is picked |
| `favicon.svg` | Primary icon |
| `robots.txt`, `sitemap.xml` | Crawler hints |
| `.nojekyll` | Skip Jekyll processing on Pages |

## Editing

- Content is plain markup in `index.html`, grouped into `<section>` blocks with ids that the navigation links to.
- Colours and sizes are CSS custom properties at the top of `site.css`. Amber (`--amber`) means one thing on the page: data moving.
- **Numbers.** Change a number in its table or `data-*` attribute, never in a script, and only to a value that can be read from its public repository, the thesis report or the project report. Where a `data-*` value repeats a visible cell, change both. Anything that was not measured carries the word "illustrative" in the visible text. Say how many runs a timing rests on, and limit a comparison to the k, the models or the layouts it holds for.
- **Widgets.** One small function each in `showcase.js`, keyed on the `data-*` hook in the table above. Give every widget content that reads without the script, put controls in a `hidden` container (the script reveals them), and drive any animation with `loop()`, which stops it off screen, in a hidden tab and behind a dialog. `atWidth()` draws an SVG at its real width, so 12 px stays 12 px. Do not use `tabular-nums` with decimals: in this font it makes the full stop as wide as a digit.
- **Diagrams.** Each `<figure data-sys="<name>">` holds an SVG with one or more `.sys-path` lines, `.node` groups and `.packet` circles, followed by a hidden `.sys-controls` block that the script reveals. A node belongs to a path through `data-path="<index>"` and says its caption through `data-say`. A packet sets its loop time in seconds with `data-dur`. The script finds where each node sits along its path by itself, so moving a node only means moving its `<rect>` and `<text>`. A path with class `sys-path--alt` is a detour (the clinician-review stub), never a lane. A second lane that replaces the first (SuperDoc's Chat) is another `.sys-path`, `sys-path--b`; in that mode the figure gets `is-b`, labels take their `data-b` text and nodes their `data-say-b` caption. Per-diagram behaviour (`superdoc`, `rag`, `medscribe`) is a small function keyed on the `data-sys` name; a diagram without one needs no script at all.
- **Phone layouts.** `data-m` attributes in each diagram hold its narrower layout: on the `svg` a viewBox, on a `path` a `d`, on a `text` `x,y[,anchor]`, on a standalone `rect` `x,y,w,h`, on a node or tool group the `x,y` of its box, on any other group a `dx,dy` shift. Text that only fits one layout carries `d-only` or `m-only`.
- The page works without JavaScript: diagrams show their static state without controls, every table, trace and list is readable (longer ones behind native `<details>`), the rails are fully drawn, there is no thread or boundary, and the hero shows its poster frame.

## Local preview

Asset paths are root-relative, so serve the folder rather than opening the file:

```sh
python -m http.server 8765
```

Then open <http://127.0.0.1:8765/>.

## Deploying

Push to `main`; Pages rebuilds in about a minute.

```sh
git add -A
git commit -m "Update site"
git push
```

The repository name must stay `Arjun-Sivasankar.github.io` (matching the hyphenated username) for GitHub to serve it at the domain root instead of under a project subpath.

## Credits

The site was rebuilt from scratch in November 2026. Its earlier version used the **Dimension** template by [HTML5 UP](https://html5up.net) (CCA 3.0); that code and its licence file remain in git history at commit `cf9e416`, and no template code is used by the current page.
