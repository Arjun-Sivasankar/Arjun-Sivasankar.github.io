# arjun-sivasankar.github.io

Personal site of **Arjun Sivasankar**, AI Engineer: <https://arjun-sivasankar.github.io/>

A projects-first showcase, not a copy of the CV. Plain HTML, one stylesheet, four small scripts. No framework, no build step, no package manager, no third-party requests. GitHub Pages serves the repository root directly.

## What is on the page

1. **Intro and hero**: a short portrait reel plays full screen once per browser session (skippable, never under reduced motion), then hands over to the hero, where the same reel sits in a studio-grey spotlight. Once the reel has played, a dashed boundary is drawn round the headline and the portrait: amber particles (data) drift inside it and cannot cross, slate particles drift outside and route round the cursor. After about 8 seconds the field slows to a still frame.
2. **Bridge and project index**: one sentence, then twelve preview cards in page order. Each has a small decorative drawing (no words, never amber; the bars and dots are drawn to the numbers on the page), its chapter, a status badge, the name and one line. They rise in as they scroll into view (CSS scroll timelines only, never under reduced motion). Each chapter opening links to its own projects.
3. **Chapter 1, in the clinic** (`#work`): SuperDoc and MedScribe as step-by-step scenes, DocScan as a still drawing of who sent documents to whom, and the private retrieval, then cards for Frontline and the avatar prototypes. Company work, so it is described and diagrammed, never shown: no Docs4D code or data is in this repository. The products were piloted. A caption says no more than what Arjun has confirmed: if a detail (an order of steps, what a switch used to do) is not confirmed, the drawing stays neutral or is labelled illustrative.
4. **Chapter 2, research** (`#research`): the Master's thesis, the INN sensor project, and a card for the access-interval paper.
5. **Chapter 3, open source** (`#open`): VoiceAgent, clinical-rag-eval, fhir-agent-bench, and an open pull request (the badge says its state, checked with `gh pr view`).
6. **Chapter 4, side builds** (`#side`): the fitness app, then cards for CardioMetabolic-Agents and earlier work at Vodafone (generic schematics).
7. **About** (`#about`, with `#path`, `#stack`, `#education`): the five roles on one rail with the projects each led to, the stack as six layers with the projects that use them, and the credentials. The long versions, and the stack drawing, are in `<details>`.

Every featured project has the same parts in the same order, in the markup and on every screen: a kicker with its status badge, the title, one true thing worth repeating (`.hook`), a one-line instruction, the visual, then **Scope and limits** (the notes a reader needs to judge a result: what is simulated, illustrative, not tested or not a fair comparison), the main action, and one **Details** section (`[data-project-details]`) with everything else. In the markup that is `.case-intro`, `.case-visual`, `.case-more`. Below 1160 px every project is one column; wider, the clinic projects and the fitness app put the visual beside the text (MedScribe excepted: its scene takes the full width) and the others run full width. A "twin" link joins a private system and a public project about the same idea. The public code is separate: never write that one became, came from or is a copy of the other.

**Scenes** (`scenes.js`). SuperDoc and MedScribe are told in steps that the reader moves through with **Previous** and **Next**; nothing plays by itself or holds the scroll. Every word is in the HTML (`data-when` says which mode a part belongs to), and the script only shows the parts for the chosen mode, marks the current step and writes one caption (`data-say` gives a shorter way to say a list). SuperDoc has **Voice / Chat** and **Fail a check**, which ends at clinician review. MedScribe has **Streaming / Chunked**: pressing one plays the words once, in the same time for both (under reduced motion they appear at once). Without the script, every step of the first mode shows; in print, every step of the mode last chosen shows. On phones the steps show one at a time.

**Diagrams** (`site.js`). Inline SVG: an amber packet travels the real pipeline, each stage lights up as it arrives, and a caption narrates it. Chevrons show the direction even when nothing moves, and they run only while on screen. Each has **Pause** and **Next stage** (clicking a node does the same); the private retrieval also has **Batched reranker** (its slow pace is illustrative, and says so). The thesis, INN and VoiceAgent pipelines sit inside a `<details>`. DocScan, CardioMetabolic-Agents and the Vodafone schematics are still drawings, not diagrams. Below 600 px each switches to a narrower layout so its labels stay at least 12 px.

**The SuperDoc film** is a plain link to the mp4, shown on the page as a large 16:9 picture with Play; the script opens it in a dialog instead. The dialog's Close button stays on screen, **Back** closes it (`window.__withBack`), and it has a **Full screen** button. The film is silent and says so.

**Project guide** (`guide.js`). From the first project until About, a bar shows the current project ("SuperDoc, 1 of 12") between **Previous** and **Next** links that name the project they open. From 900 px it sits under the header and a rail of twelve dots sits on the thread; below 900 px the bar sits at the bottom. The middle button opens all twelve cards in a dialog (Back, Close, Esc and a click outside close it). Left and Right move between projects when nothing else has the focus. A link to something inside a closed **Details** opens it first. The header's height is measured into `--nav-h`, so every jump lands clear of the header and the bar. None of it exists without the script, and none of it prints.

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

**Scroll work** uses native scroll-driven animations (`animation-timeline`) where the browser has them, so no scroll listener is registered; elsewhere one passive listener with one rAF-throttled update does the same. Under reduced motion the full-screen intro is skipped but the hero portrait still plays once (it is short and muted), the thread is simply drawn, the hero boundary is one still frame, and the diagrams' packets keep moving with a Pause button while the dash flow and the blinking dot stop (a single constant, `REDUCED_STARTS_PAUSED` in `site.js`, starts the diagrams paused instead). The showcase widgets start nothing by themselves in any mode. Under reduced motion the race and **Build it up** still run when pressed, because the wait is the point, and **Stop** or **Show all** ends them; the decorative waves stay still. The fitness figure does not animate: its button becomes **Next pose**. Each has its own switch at the top of `showcase.js`: `raceStill`, `ladderStill`, `poseStill`.

**Test flags.** `?noscrolltl` forces the scroll fallback in a browser that has scroll timelines. `?perf` records the cost of every animation loop in `window.__motion` (`{ n, sum, max }` in ms for `diagrams`, `showcase`, `perimeter` and, in the fallback, `scroll`), and adds `window.__poseTest()`, which runs three angle sequences through the fitness state machine (expected repetitions: 1, 0, 0).

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | The whole page: the diagram SVGs, the data tables and traces |
| `assets/css/site.css` | All styling, including print and reduced-motion rules |
| `assets/js/site.js` | Progressive enhancement: intro, hero reel and boundary, diagrams and their controls, the thread, current-section marker, path and stack rails, film dialog, and the shared helpers `__watchLine`, `__withBack` and `__syncs` |
| `assets/js/scenes.js` | The SuperDoc and MedScribe scenes |
| `assets/js/guide.js` | The project bar, rail, list and arrow keys, and opening Details for links into them |
| `assets/js/showcase.js` | The project interactives. Space is kept for them at once; each is set up when it comes within 600 px of the screen |
| `assets/fonts/` | Schibsted Grotesk, self-hosted (no Google Fonts request, which matters under GDPR) |
| `assets/video/reel.mp4` | The portrait reel |
| `assets/video/superdoc-film.mp4` | The 40 s SuperDoc film, opened from its case study |
| `assets/cv/` | The CV behind the Download CV links (built from the current baseline, phone number left out) |
| `assets/img/` | Reel poster, SuperDoc film posters (the calm opening frame, `superdoc-film-poster-calm.jpg`, shows on the page and, fetched only when the film is about to open, in the dialog), social card, touch icon |
| `assets/img/inn/` | Conductivity maps from the INN project report (image set 1), cropped to the map. Only the two visible ones load; the others load when their dot is picked |
| `favicon.svg` | Primary icon |
| `robots.txt`, `sitemap.xml` | Crawler hints |
| `.nojekyll` | Skip Jekyll processing on Pages |

## Editing

- Content is plain markup in `index.html`, grouped into `<section>` blocks with ids that the navigation links to.
- Colours and sizes are CSS custom properties at the top of `site.css`. Amber (`--amber`) means one thing on the page: what is live. That is data moving, the current scene step, or the current project on the rail.
- **Numbers.** Change a number in its table or `data-*` attribute, never in a script, and only to a value that can be read from its public repository, the thesis report or the project report. Where a `data-*` value repeats a visible cell, change both. Anything that was not measured carries the word "illustrative" in the visible text. Say how many runs a timing rests on, and limit a comparison to the k, the models or the layouts it holds for.
- **Widgets.** One small function each in `showcase.js`, keyed on the `data-*` hook in the table above. Give every widget content that reads without the script, put controls in a `hidden` container (the script reveals them), and drive any animation with `loop()`, which stops it off screen, in a hidden tab and behind a dialog. `atWidth()` draws an SVG at its real width, so 12 px stays 12 px. Do not use `tabular-nums` with decimals: in this font it makes the full stop as wide as a digit.
- **Diagrams.** Each `<figure data-sys="<name>">` holds an SVG with one or more `.sys-path` lines, `.node` groups and `.packet` circles, followed by a hidden `.sys-controls` block that the script reveals. A node belongs to a path through `data-path="<index>"` and says its caption through `data-say`. A packet sets its loop time in seconds with `data-dur`. The script finds where each node sits along its path by itself, so moving a node only means moving its `<rect>` and `<text>`. A path with class `sys-path--alt` is a detour (the clinician-review stub), never a lane. Per-diagram behaviour (now only `rag`) is a small function keyed on the `data-sys` name; a diagram without one needs no script at all.
- **Scenes.** Each step is an `.step` in `[data-scene]`; give mode-specific parts `data-when="<mode>"` (several words must all match). Keep every word in the HTML.
- **Projects in the guide.** The bar, rail and list are built from the index cards (`a[data-project]`), so a new project needs a card with `data-project="<its id>"`, in page order.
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
