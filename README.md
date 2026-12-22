# Portfolio — Sai Venkat (v3.1, "Trained")

Static site: plain HTML, CSS and JavaScript. No framework, no build step, no dependencies, no CDN.
Older versions are kept unchanged in `../Portfolio-v1-2026-12-22/` and `../Portfolio-v2-2026-12-22/`.

## Concept

The site behaves like a model being trained.
- **Hero:** ~5,500 particles start as noise and are fitted to my name. The cursor adds noise, a click re-initialises.
  The log shows the simulation's real error (mean px distance to target), not a model metric.
- **Three flagship "worlds"**, each its own colour and built from the project's real outputs:
  01 receipts (orange: scan a receipt, flip base vs fine-tuned JSON), 02 retrieval (cobalt: a question fires beams to
  its 5 sources, the answer types out with clickable citations), 03 churn (forest/lime: 2,768 customer dots, pick an
  offer policy, see the real £ result).
- **The wall:** all 19 public repos as animated picture tiles (badge + title + one number); click opens a detail drawer.
  Each picture is drawn from the repo's real data (confusion matrix, RFM segments, commit calendar, grader counts…)
  or animates how the system works (queues, pipelines, DAGs). A timeline curve above links to the tiles.
- **Effects:** custom cursor, cursor-following previews on the index rows, split-word headline reveals, scroll-speed
  marquee, sections that open as they scroll in, magnetic buttons, number scramble, tile tilt and glare. All off under reduced motion.
- **Case pages** (`work/`): the v2 story pages re-skinned by `css/case-v3.css`, hero in the world colour.

## Preview

```fish
cd Portfolio
python -m http.server 8765
# open http://127.0.0.1:8765
```

Opening `index.html` from the folder also works (fonts are embedded). Email copy needs localhost/https; otherwise it opens the mail app.

## Files

| Path | What it is |
|---|---|
| `index.html` | Home: hero, index, worlds 01–03, training log, contact |
| `css/v3.css` | Home styles. Colours at the top in `:root` |
| `css/case-v3.css` | Re-skins the case pages (loaded after `css/style.css`) |
| `css/fonts.css` | Embedded fonts: Anton, Inter Tight, JetBrains Mono, Instrument Serif, Noto Sans Telugu (all SIL OFL) |
| `js/v3-hero.js` | Particle name |
| `js/v3-worlds.js` | Worlds 01 (receipts) and 02 (retrieval cloud) |
| `js/v3-churn.js` | World 03 (churn swarm) |
| `js/repos.js` | **The repo tiles: edit text, badges, numbers and links here** |
| `js/v3-log.js` | The wall: tiles, picture runner, drawer, timeline curve, filters, row previews |
| `js/viz-a.js`, `viz-b.js`, `viz-c.js` | One animated canvas picture per repo (`window.VIZ[repo name]`) |
| `js/v3-fx.js` | Effects layer |
| `js/v3-site.js` | Reveals, Ctrl+K palette, email copy |
| `js/data.js` | Recorded outputs from the project repos (receipts, RAG answers, churn policies) |
| `js/main.js`, `js/charts.js`, `js/figures.js`, `js/case.js`, `css/style.css` | Case-page code from v2 |
| `assets/repos/` | 2 images taken from my repos (capstone results screen, exo-intel SHAP plot) |

## Content rules

- Numbers come from the project repos (READMEs, saved results, notebook outputs), checked December 2026.
- Prototypes, scaffolds, team projects and forks are labelled as such on their tiles.
- Illustrative parts (dot positions, orbit radii, mechanism animations) are labelled or carry no numbers.

## Tested (headless Chrome, 22 Dec 2026)

Every page at 360, 390, 900, 1280, 1920 px wide: no console errors, no sideways scroll. Hero, all three worlds,
log filters and cards, palette, email copy, reduced motion and opening from the folder checked.
Not tested: a real phone, Firefox, Safari, frame rate on real hardware.

## Design references (techniques only, nothing copied)

cydstumpel.nl, gilhuybrecht.com, leoparpeix.com, hontran.dev, lhbzr.com, dennissnellenberg.com; patterns from wallofportfolios.in.

## Hosting

GitHub Pages from this repository (https://saiiexd.github.io/).
