# DesignPath

### ▶️ Live: **[designpath.sjapathway.com](https://designpath.sjapathway.com)**

**The SJA Design System, built in the open: design tokens, an open SVG icon pack, accessible components and an accessibility toolkit.**

DesignPath is an open-source project by [SJA Pathway](https://sjapathway.com) for the **UI/UX Design** track. Small product teams and solo builders rarely have a design system: colours drift, icons come from five different sets, and contrast problems ship because nobody checked. DesignPath gives them one source of truth that works in Figma and in code, and gives designers a real, reviewable system to contribute to for their portfolio.

## What's in here

| Part | What it does today | Where |
|---|---|---|
| **Design tokens** | Colour scales, light and dark semantic colours, type, spacing, radius and shadow in one file, built to CSS custom properties and flat JSON | `tokens/` |
| **Icon pack** | 25 self-drawn 24px stroke icons on one grid, `currentColor`, tagged for search | `icons/` |
| **Component showcase** | Framework-free, accessible button, text field, switch, badge, alert and card that theme from the tokens | `components/` |
| **Accessibility toolkit** | WCAG 2.2 contrast maths with AA/AAA verdicts and a nearest-passing-colour suggestion | `lib/contrast.js` |
| **Palette tools** | Ten-step tonal scales, modular type scales and spacing grids from one input | `lib/palette.js` |

### Try the tools live

![The DesignPath site in dark mode: the artboard hero and the open-source design system](docs/screenshot.jpg)

The [live site](https://designpath.sjapathway.com/#demo) runs four tools in your browser, using the repo's own `lib/` code. Nothing is uploaded.

- **Contrast checker**: pick a text and background colour, get the ratio, pass or fail for AA and AAA (normal text, large text, UI components), a live preview, and a one-click fix that keeps the hue.
- **Token generator**: one brand colour becomes a 50 to 900 tonal scale, a type scale (pick the ratio and base size) and a spacing scale, with the CSS custom properties ready to paste.
- **Icon pack**: search by name or tag (try "delete" or "dark mode") and click to copy the SVG.
- **Components**: the components rendered live and themed with the palette you just generated: step 600 in light mode, step 300 in dark mode.

All sample content (the Juniper Clinic form, the email address, the card copy) is fictional.

## Run it locally

Requires Node 20 or newer. The libraries have no dependencies.

```bash
git clone https://github.com/SJA-Pathway/DesignPath.git
cd DesignPath
npm run verify          # builds tokens + icons, runs the tests, checks tasks.json and issues.json

cd site
npm install             # only Wrangler, for the local server and deploys
npm run dev             # builds site/dist and serves it at http://localhost:8787
```

Other scripts from the repo root:

```bash
npm run build:tokens    # tokens/tokens.json -> tokens/dist/tokens.css + tokens.json
npm run build:icons     # icons/svg + icons/meta.json -> icons/dist/icons.json
npm test                # node --test test/
npm run issues          # regenerate issues.json from tasks.json
```

Use the tokens and components in any page:

```html
<link rel="stylesheet" href="tokens/dist/tokens.css">
<link rel="stylesheet" href="components/components.css">
<body class="ds">
  <button class="ds-btn ds-btn--primary" type="button">Save changes</button>
</body>
```

Or the maths in JavaScript:

```js
import { contrastRatio, verdicts, nearestPassing } from "./lib/contrast.js";
import { tonalScale, typeScale } from "./lib/palette.js";

verdicts(contrastRatio("#c9952f", "#fffdf8")).aaNormal; // false
nearestPassing("#c9952f", "#fffdf8", 4.5);              // a darker gold that passes
tonalScale("#2f7d7a")[600];
```

### Environment variables

Nothing needs a secret today. AI tasks on the board read these names from your own `.env` (see `.env.example`; never commit values): `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`.

## Project layout

| Path | What it is |
|---|---|
| `tokens/tokens.json` | Source tokens. Semantic colours reference the scales with `{color.amber.600}` |
| `tokens/build.mjs` | Flattens and resolves tokens into `tokens/dist/` |
| `icons/svg/*.svg`, `icons/meta.json` | The icon pack and its search tags |
| `icons/build.mjs` | Validates icons (24x24 viewBox, no fixed colours) and writes `icons/dist/icons.json` |
| `components/components.css`, `components/index.html` | Components and a standalone example page |
| `lib/contrast.js`, `lib/palette.js` | Shared maths, used by the site, the build and the tests |
| `test/` | `node --test` suites |
| `scripts/verify.mjs` | Local verification. There is no hosted CI: run this before every PR |
| `scripts/make-issues.mjs` | Builds `issues.json` from `tasks.json` |
| `tasks.json`, `issues.json` | The task board (100 tasks) and the matching GitHub issues |
| `site/` | The live site: static assets on Cloudflare Workers |

## How the site and task board work

`site/scripts/build.mjs` builds the tokens and icons, then copies `site/public`, the repo's `lib/`, `components/components.css`, the built token and icon data, and `tasks.json` into `site/dist`. The demo imports `lib/contrast.js` and `lib/palette.js` directly, so the site always runs the same code as the tests.

The task board on the site is rendered from [`tasks.json`](tasks.json): 100 tasks across tokens, icons, components, accessibility and the site itself, filterable by track (Design, Web, AI, Docs & content), feature, level and status. **Claim on GitHub** opens a pre-filled issue titled with the task id. Mark the task `"status": "done"` in the same PR that ships it and its feature's progress bar fills.

Deploy (maintainers): `cd site && npm run deploy` publishes the `designpath` Worker at designpath.sjapathway.com.

## Design notes

The site shares a family look with the other SJA Pathway open-source projects: warm paper neutrals, the SJA Pathway gold as the single accent, Fraunces headings, Instrument Sans body text and JetBrains Mono for code. The hero is an artboard where a pen tool draws a bezier curve, then the system fills in around it: a type specimen, a swatch row, a button and a redline.

- Light and dark mode follow your system setting, with a toggle in the navbar. Dark mode is its own palette, not an inversion.
- Motion: scroll reveals, card lifts, staggered swatches and icons, a count-up challenge counter and skeleton loading states. All of it respects `prefers-reduced-motion`.
- Phone first: checked at 390px wide with no horizontal scroll and tap targets of at least 44px. Tabs support arrow keys, and every control has a visible focus ring.

## Who can contribute

Contributing is **completely free and open to everyone**. This track is aimed at people with **2–3 years of UI/UX or product design experience**, because the work is real and largely self-directed. **If you have strong projects, 1 year works too.**

1. Pick an open task on the [task board](https://designpath.sjapathway.com/#tasks). Good first issues are a gentle start.
2. Click **Claim on GitHub** so nobody duplicates your work.
3. Fork, branch as `feat/<task-id>-short-name`, and run `npm run verify` before opening a PR.
4. Mark the task done in `tasks.json` in the same PR.
5. Say hello on Discord.

Keep PRs to one logical change, explain *why* as well as *what*, and be kind in reviews. Everyone here is learning.

### Monthly challenge

Make **50 meaningful commits this month** and you'll get a **certificate of appreciation**, plus a feature on SJA Pathway's LinkedIn and website. Meaningful means real work: features, fixes, tests and docs.

> This is separate from the **internship certificate and reference letter**, which come with the paid [internship plans](https://sjapathway.com/#pricing).

## Community

| | |
|---|---|
| Discord (100+ members) | [discord.gg/N2hvaYvQDS](https://discord.gg/N2hvaYvQDS) |
| WhatsApp channel (1,000+ followers) | [Follow the channel](https://whatsapp.com/channel/0029Vb6wksoL7UVaeAyIRA1N) |
| GitHub | [github.com/SJA-Pathway/DesignPath](https://github.com/SJA-Pathway/DesignPath) |
| Other Paths | [Cairn (WebPath)](https://webpath.sjapathway.com) · [AIPath](https://aipath.sjapathway.com) · [Lifeloop (AppPath)](https://apppath.sjapathway.com) · [PlayPath](https://playpath.sjapathway.com) |
| Website | [sjapathway.com](https://sjapathway.com) |
| Contact | info@sjapathway.com |

## Deployment

The live site at [designpath.sjapathway.com](https://designpath.sjapathway.com) is served by one shared Cloudflare Worker that hosts every SJA Pathway Path site. Its source is in [`SJA-Pathway/AIPath` → `hub/`](https://github.com/SJA-Pathway/AIPath/tree/main/hub). `npm run deploy` in `site/` builds `site/dist` locally; maintainers then deploy from the hub (`cd hub && node build.mjs && npx wrangler deploy`), which picks up this repo's `site/` build.

## Licence

MIT. See [LICENSE](LICENSE). The icons are MIT licensed too.
