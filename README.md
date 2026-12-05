# arjun-sivasankar.github.io

Personal site of **Arjun Sivasankar**, AI Engineer: <https://arjun-sivasankar.github.io/>

A projects-first showcase, not a copy of the CV. Plain HTML, one stylesheet, four small scripts. No framework, no build step, no package manager, no third-party requests. GitHub Pages serves the repository root directly.

Two pages: the home page (`index.html`) and the open-source page (`open-source/index.html`). They share the header, the footer, the stylesheet and the scripts.

**Names.** The systems built at Docs4D are described in plain words ("a medical conversational agent", "live clinical transcription", "an OCR service for patient documents", "the clinician dashboard", "the mobile app"). The names Docs4D gave its services must never appear on the site: not in text, ids, file names or the film. The checks kept outside this repository fail on them. The one exception is the CV file in `assets/cv/`, which keeps them.

## What is on the site

1. **Hero** (home): the page opens straight on the hero, with no full-screen intro (removed on 3 Dec 2026). A short portrait reel plays once in a studio-grey spotlight, also under reduced motion. Nothing else moves in the hero: the drifting dots were removed on 5 Dec 2026, and no line is drawn round it. The hero stays dark in light mode: it is the portrait's studio.
2. **Projects** (`#index`): nine preview cards with filters (All, In the clinic, Research, Side builds). Each card has its own small decorative drawing (no words; the bars and dots are drawn to the numbers on the page) with one amber mark for the thing the project is about, its group, a status badge, an arrow, the name and one line. A hovered or focused card gets an amber edge. On phones (600 px and less) the header is one row (the contact button becomes an envelope; under 360 px the three links take a second row so that all stay in view), the filters are one row that scrolls sideways, and the cards go one per row with the drawing beside the text. **A card opens its project as its own view**: the rest of the page steps aside. Under the cards, one band links to the open-source page, and **Four smaller builds** (a `<details>`) holds the clinician dashboard, the avatar prototypes and two earlier pieces of work at Vodafone (generic schematics).
3. **About** (`#about`, with `#path`, `#stack`, `#education`): the five roles on one strip with the projects each led to, then the degrees, paper, patent and award as five one-line rows. Everything longer (what each role involved, the stack as six layers with the projects that use them, every tool, the credentials in full) is in one `<details>`; a link to `#stack` opens it.
4. **The projects themselves** sit in three hidden groups (`.chapter`: `#work` in the clinic, `#research`, `#side`). Clinic work is company work, so it is described and diagrammed, never shown: no Docs4D code or data is in this repository. The products were piloted. A caption says no more than what Arjun has confirmed: if a detail (an order of steps, what a switch used to do) is not confirmed, the drawing stays neutral or is labelled illustrative.
5. **Open source** (`/open-source/`): VoiceAgent, clinical-rag-eval and fhir-agent-bench as three cards that open the same way, and an open pull request (the badge says its state, checked with `gh pr view`).

Every featured project has the same parts in the same order, in the markup and on every screen: a kicker with its status badge, the title, one true thing worth repeating (`.hook`), a one-line instruction, the visual, then **Scope and limits** (the notes a reader needs to judge a result: what is simulated, illustrative, not tested or not a fair comparison), the main action, and one **Details** section (`[data-project-details]`) with everything else. In the markup that is `.case-intro`, `.case-visual`, `.case-more`. Below 1160 px every project is one column; wider, the clinic projects and the fitness app put the visual beside the text (live transcription excepted: its scene takes the full width) and the others run full width. A "twin" link joins a private system and a public project about the same idea. The public code is separate: never write that one became, came from or is a copy of the other.

**Views** (`views.js`). With the script, the project groups are closed and a project shows only when its card, or a link to it, opens it (`#p-…` in the address, so every project has its own link and **Back** returns to the cards where they were). A bar names the project ("Live clinical transcription, 2 of 9") between **All projects** and **Previous / Next** links; from 900 px it sits under the header, below that at the bottom of the screen. Left and Right step through the projects when nothing else has the focus, and Escape returns to the cards. A link to something inside a closed `<details>` opens it first. From 900 px, a project whose page does not fill the screen opens its **Details** by itself, once. Opening a project moves the focus to its heading; coming back returns it to the card. Where the browser has view transitions, the change is a short cross-fade (never under reduced motion). The header's height is measured into `--nav-h`. Without the script the home page is one long page with every project open; the same on paper, and with `?all` in the address.

**Light and dark.** The switch in the header sets `data-theme` on `<html>` and remembers the choice (`localStorage`); before a choice the system setting decides, and a small inline script sets it before the first paint. All colours are tokens at the top of `site.css`, defined once for dark and once for light. The hero and the film stay dark in both modes.

**Scenes** (`scenes.js`). The conversational agent and live transcription are told in steps that the reader moves through with **Previous** and **Next**; nothing plays by itself or holds the scroll. Every word is in the HTML (`data-when` says which mode a part belongs to), and the script only shows the parts for the chosen mode, marks the current step and writes one caption (`data-say` gives a shorter way to say a list). The agent has **Voice / Chat** and **Fail a check**, which ends at clinician review. Transcription has **Streaming / Chunked**: pressing one plays the words once, in the same time for both (under reduced motion they appear at once). Without the script, every step of the first mode shows; in print, every step of the mode last chosen shows. On phones the steps show one at a time.

**Diagrams** (`site.js`). Inline SVG: an amber packet travels the real pipeline, each stage lights up as it arrives, and a caption narrates it. Chevrons show the direction even when nothing moves, and they run only while on screen. Each has **Pause** and **Next stage** (clicking a node does the same); the private retrieval also has **Batched reranker** (its slow pace is illustrative, and says so). The thesis, INN and VoiceAgent pipelines sit inside a `<details>`. The OCR service, CardioMetabolic-Agents and the Vodafone schematics are still drawings, not diagrams. Below 600 px each switches to a narrower layout so its labels stay at least 12 px. A diagram in a project that was closed when the page loaded is measured when the project opens (`viewchange`).

**The films.** The conversational agent and live transcription each have a short silent film: a plain link to the mp4, shown in its project as a 16:9 picture with Play; the script opens it in a dialog instead (`data-film="agent"` opens `#film-agent`, and so on). Each dialog carries a written description of its film. The dialog's Close button stays on screen, **Back** closes it (`window.__withBack`), and it has a **Full screen** button. Both films are silent and say so. Their sources are HyperFrames projects kept outside this repository.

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

**The rails.** The stack packet sits on one line at 58% of the viewport as you scroll. The path rail is horizontal from 900 px, so it fills once when that line reaches it; on phones it is vertical and fills as you read. There is no line down the side of the page (removed on 3 Dec 2026).

**Scroll work** uses native scroll-driven animations (`animation-timeline`) where the browser has them, so no scroll listener is registered; elsewhere one passive listener with one rAF-throttled update does the same. Under reduced motion the hero portrait still plays once (it is short and muted), the hero's dots are one still frame, and the diagrams' packets keep moving with a Pause button while the dash flow and the blinking dot stop (a single constant, `REDUCED_STARTS_PAUSED` in `site.js`, starts the diagrams paused instead). The showcase widgets start nothing by themselves in any mode. Under reduced motion the race and **Build it up** still run when pressed, because the wait is the point, and **Stop** or **Show all** ends them; the decorative waves stay still. The fitness figure does not animate: its button becomes **Next pose**. Each has its own switch at the top of `showcase.js`: `raceStill`, `ladderStill`, `poseStill`.

**Test flags.** `?all` opens every project on one long page. `?noscrolltl` forces the scroll fallback in a browser that has scroll timelines. `?perf` records the cost of every animation loop in `window.__motion` (`{ n, sum, max }` in ms for `diagrams`, `showcase`, `perimeter` and, in the fallback, `scroll`), and adds `window.__poseTest()`, which runs three angle sequences through the fitness state machine (expected repetitions: 1, 0, 0).

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | The home page: the cards, the clinic, research and side projects with their diagram SVGs and data, About |
| `open-source/index.html` | The open-source page: its three projects with their data tables and traces |
| `assets/css/site.css` | All styling, including print and reduced-motion rules |
| `assets/js/site.js` | Progressive enhancement: hero reel, diagrams and their controls, current-section marker, path and stack rails, film dialog, and the shared helpers `__watchLine`, `__withBack` and `__syncs` |
| `assets/js/views.js` | One project at a time (cards, bar, keys, Back), the card filters, and the light and dark switch |
| `assets/js/scenes.js` | The two step-by-step scenes |
| `assets/js/showcase.js` | The project interactives. Space is kept for them at once; each is set up when it comes within 600 px of the screen |
| `assets/fonts/` | Schibsted Grotesk, self-hosted (no Google Fonts request, which matters under GDPR) |
| `assets/video/reel.mp4` | The portrait reel |
| `assets/video/agent-film.mp4` | The silent film of the conversational agent, opened from its project |
| `assets/video/transcription-film.mp4` | The silent film of live clinical transcription (33 s), opened from its project |
| `assets/cv/` | The CV behind the Download CV links (built from the current baseline, phone number left out) |
| `assets/img/` | Reel poster, film posters (the calm frames, `agent-film-poster-calm.jpg` and `transcription-film-poster-calm.jpg`, show on the page and, fetched only when the film is about to open, in the dialog), social card, touch icon |
| `assets/img/inn/` | Conductivity maps from the INN project report (image set 1), cropped to the map. Only the two visible ones load; the others load when their dot is picked |
| `favicon.svg` | Primary icon |
| `robots.txt`, `sitemap.xml` | Crawler hints |
| `.nojekyll` | Skip Jekyll processing on Pages |

## Editing

- Content is plain markup in the two HTML files. The header, footer and `<head>` are repeated in both: change them in both.
- Colours and sizes are CSS custom properties at the top of `site.css`, once for dark and once for light (plus a copy of the light set for visitors without the script). Never write a colour anywhere else. Amber (`--amber`) means one thing on the page: what is live. That is data moving or the current scene step. The one other use is the single mark in each card drawing (`--amber-mark`, a darker amber in light mode so it keeps 3:1 on the drawing). `--amber-text` is the darker amber for small text in light mode.
- **Numbers.** Change a number in its table or `data-*` attribute, never in a script, and only to a value that can be read from its public repository, the thesis report or the project report. Where a `data-*` value repeats a visible cell, change both. Anything that was not measured carries the word "illustrative" in the visible text. Say how many runs a timing rests on, and limit a comparison to the k, the models or the layouts it holds for.
- **Widgets.** One small function each in `showcase.js`, keyed on the `data-*` hook in the table above. Give every widget content that reads without the script, put controls in a `hidden` container (the script reveals them), and drive any animation with `loop()`, which stops it off screen, in a hidden tab and behind a dialog. `atWidth()` draws an SVG at its real width, so 12 px stays 12 px. Do not use `tabular-nums` with decimals: in this font it makes the full stop as wide as a digit.
- **Diagrams.** Each `<figure data-sys="<name>">` holds an SVG with one or more `.sys-path` lines, `.node` groups and `.packet` circles, followed by a hidden `.sys-controls` block that the script reveals. A node belongs to a path through `data-path="<index>"` and says its caption through `data-say`. A packet sets its loop time in seconds with `data-dur`. The script finds where each node sits along its path by itself, so moving a node only means moving its `<rect>` and `<text>`. A path with class `sys-path--alt` is a detour (the clinician-review stub), never a lane. Per-diagram behaviour (now only `rag`) is a small function keyed on the `data-sys` name; a diagram without one needs no script at all.
- **Scenes.** Each step is an `.step` in `[data-scene]`; give mode-specific parts `data-when="<mode>"` (several words must all match). Keep every word in the HTML.
- **A new project** needs an `<article class="case" id="p-…">` inside a `.chapter`, and a card in that page's `.index-grid` with `href="#p-…"`, `data-project="p-…"` and, on the home page, `data-group` on its `<li>`. The bar and the keys follow the order of the cards. A link from one page to a project on the other is `/#p-…` or `/open-source/#p-…`.
- **Phone layouts.** `data-m` attributes in each diagram hold its narrower layout: on the `svg` a viewBox, on a `path` a `d`, on a `text` `x,y[,anchor]`, on a standalone `rect` `x,y,w,h`, on a node or tool group the `x,y` of its box, on any other group a `dx,dy` shift. Text that only fits one layout carries `d-only` or `m-only`.
- Both pages work without JavaScript: every project is open on one long page, the system picks light or dark, diagrams show their static state without controls, every table, trace and list is readable (longer ones behind native `<details>`), the rails are fully drawn, there are no drifting dots, and the hero shows its poster frame.

## Local preview

Asset paths are root-relative, so serve the folder rather than opening the file:

```sh
python -m http.server 8765
```

Then open <http://127.0.0.1:8765/> and <http://127.0.0.1:8765/open-source/>.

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
