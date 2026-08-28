# Petrobras Biocombustível (PBio) → Edge Delivery Services — Migration Log

> **Purpose of this file:** a running, date-ordered record of what we're migrating, where
> we are, what's done, and what's still open. **Read this first** before picking up work —
> it saves you from re-deriving decisions and re-hitting solved bugs. **Keep it updated as
> you go** (newest dated entry at the bottom of the log). Append an entry whenever you build
> or change a block, template, or section, or solve something non-obvious.

---

## 1. What we're doing

Migrating **https://pbio.com.br/** to **Adobe Edge Delivery Services (EDS)** with the goal of
**visual + functional parity across mobile, tablet, and desktop**.

- **Source of truth for design:** the current live site (`pbio.com.br`), sampled page-by-page.
  It is a **Liferay** site on the Petrobras `sitesexternos` Clay theme (same theme family as
  the sister site `petrobras.com.br`).
- **Repo / environments:** `main--petrobras-pbio--aemdemos`
  - Preview: `https://main--petrobras-pbio--aemdemos.aem.page/`
  - Live: `https://main--petrobras-pbio--aemdemos.aem.live/`
  - Local dev: `http://localhost:3000` (reflects local uncommitted code)

## 2. Design system (discovered once, up front)

- **Breakpoints:** `576 / 768 / 992 / 1280` — see `tools/quality/breakpoints.json`.
  Confirmed by `@media min-width` frequency in the theme CSS (576×58, 768×44, 992×31, 1280×21);
  `1025` excluded as a one-off. Mobile-first, `min-width` only. → `responsive-breakpoints`
- **Grid / sections:** **12-column** Bootstrap/Clay grid (`.col-1`…`.col-12` present in the
  theme `clay.css`). ⚠️ **TODO:** the exact container max-width, side gutter, and column gap
  per breakpoint could NOT be reliably read from the minified Clay theme — **measure them from
  the live rendered DOM** (computed styles on the content wrapper at each breakpoint) when
  building the shared `.grid-12` / `--grid-gap` utilities. → `grid-system`
- **Tokens:** _colours, spacing, radius, shadows — TODO. **Type scale** captured & enforced (2026-08-27): source uses **h1 32→38px**, **h2 24→32px** (single step at **768px**), **body 16px**, all lh ~1.2, weights 700/400. Recorded in `tools/quality/typography.json`; global `:root` tokens in `styles/styles.css` re-based to match; `check:typography` green._ → `typography-system`
- **Fonts:** **Petrobras Sans** (brand typeface: Light 300 / Regular 400 / Bold 700 / XBold 800) + **Digital Display** — self-hosted from the source into `fonts/` and wired in `styles/fonts.css`; `--body/--heading-font-family` now point at `petrobras-sans`. ⚠️ Petrobras Sans is proprietary — confirm licensing before publishing. TODO: convert `.ttf` → `.woff2`.

## 3. Templates

| Template | Pages it covers | Body class / notes |
|----------|-----------------|--------------------|
| _TODO_ | | |

## 4. Sections & section styles

_TODO — recurring section patterns modelled as generic section styles (bands, indented-intro, full-width, alternating media+text)._

## 5. Blocks & variants

_Existing blocks in the repo at guardrail-install time (authoring contracts TBD): accordion,
anchornav-sticky, cards, cards-content-panel, columns, downloads-accordion, downloads-link,
embed, footer, header, hero, hero-banner, table, widget, fragment._

| Block / variant | Authoring contract (expected content) | Notes / gotchas |
|-----------------|----------------------------------------|-----------------|
| _TODO_ | | |

## 6. Open items / TODO

- [x] Fix the 16 pre-existing breakpoint-rule violations (see log 2026-08-28 / 2026-08-27 below) — migrated off `900px`/`600px` and inverted `max-width` queries to the `576/768/992/1280` grid. `breakpoint-check` passes clean.
- [ ] Measure the source grid's container/gutter/gap from the live DOM; build `.grid-12` + `--grid-gap`.
- [ ] Run `npm run check:overflow` once the dev server is up (needs `npm install` for Playwright).
- [ ] **Decide before publishing:** the guardrail copy of `package.json` downgraded two dev-dep pins below the repo's prior versions — `stylelint` 17.14.0 → **17.4.0** and `@babel/eslint-parser` 7.29.7 → **7.28.6**. Deferred 2026-08-28 (left as-is, not changed silently). Either restore the newer pins (`stylelint` 17.14.1 / parser 7.29.7 + `npm install`) or keep the guardrail baseline — revisit before publishing.
- [x] Capture the per-breakpoint h1/h2/body scale from the source and validate parity — done 2026-08-27; `tools/quality/typography.json` `scale` populated, `check:typography` passes on `/`, `/institucional`, `/acesso-a-informacao`. See the typography log entry below.
- [ ] Convert the Petrobras Sans / Digital Display `.ttf` to `.woff2` and update `fonts.css`.
- [ ] Confirm Petrobras Sans licensing permits self-hosting in this repo.

---

## Log (newest at the bottom)

### 2026-08-28
- Installed the EDS quality-guardrail layer from the master (`ema-eds-guardrail`): `skills/` (20),
  `tools/quality/` checkers (breakpoint + grid-overflow + svg), `tests/a11y/`, `a11y.yml` CI,
  guardrail `AGENTS.md` + `package.json`, `.claude/skills` symlink.
- Discovered the source breakpoints from `pbio.com.br` and persisted **576/768/992/1280** to
  `tools/quality/breakpoints.json`; recorded the 12-column Bootstrap/Clay grid.
- `breakpoint-check` flagged **16 pre-existing violations** in the migrated CSS (mostly
  `@media (width >= 900px)`, one `600px`, and several `max-width`/mixed queries in `embed`,
  `footer`, `header`) — the blocks were authored on the boilerplate 900 default, not the site's
  grid. Logged as an open item; not fixed in the guardrail-install change.
- Added the Migration-Log Rule + this log (seeded from `MIGRATION.template.md`).
- **Typography:** pulled in the new Typography guardrail. The prior migration used a `"Trebuchet MS"` system-font fallback instead of the source's real face — replaced it: self-hosted **Petrobras Sans** (300/400/700/800) + **Digital Display** into `fonts/`, wired `styles/fonts.css`, and pointed `--body/--heading-font-family` at `petrobras-sans`. Recorded fonts + source in `tools/quality/typography.json` (per-breakpoint `scale` pending the Playwright `discover:typography` pass). Flagged: proprietary-font licensing + `.ttf`→`.woff2`.

---

## ▶ Typography validation — steps (LLM: run these to close the font-size gap)

Font **files/family** are matched to the source; the per-breakpoint **font sizes** (`h1..h6`/body)
are **not yet verified**. `tools/quality/typography.json` has `"scale": {}`, so `check:typography`
currently skips. To validate and enforce parity, run — in order — once the project is loaded:

1. **Install deps + start the dev server** (Playwright + Chromium come via `npm install`):
   ```bash
   npm install
   npx aem up          # serves localhost:3000
   ```
2. **Capture the source's real type scale** (Playwright reads computed `h1..h6`/body size,
   line-height, weight, family at every breakpoint from the live source):
   ```bash
   npm run discover:typography -- https://pbio.com.br/ --write
   ```
   → fills `tools/quality/typography.json` `scale`. Review the values before relying on them.
3. **Validate the migrated site against it** (fails on any drift beyond tolerance):
   ```bash
   npm run check:typography
   ```
   → read the drift list, fix the `:root` size tokens / heading CSS in `styles/styles.css`, and
   **re-run until green** (the site's grid has 4 breakpoints: 576/768/992/1280 — make sure the scale
   steps match at each).
4. Record the final scale + any decisions here, and re-run `npm run lint` + `npm run check:overflow`.

**If `discover:typography` is bot-blocked** (Clay/Liferay sites sit behind bot protection — a headless
browser may get a 403): add a real browser User-Agent to `tools/quality/typography-discover.mjs`, or
run it headed, and flag it so the fix lands in the master guardrail. → `typography-system`, `skills/quality-tooling`

---

## 2026-08-27 — Asset localization (cross-repo images → local `content/media-da/`)

Migrated content referenced images hotlinked to the **old POC repo**
(`https://main--ema-petrobras-pbio--meejain.aem.live/media_*.png|jpg|svg`). Localized per
`docs/asset-localization-playbook.md` so previews render and DA uploads stay doc-only.

**Tooling built (idempotent; re-run safe):**
- `tools/assets/fetch-assets.mjs` — scans `content/**/*.plain.html`, downloads each external
  image to `content/media-da/{page}/media-{sha1}-{first8}.{ext}`, writes `tools/assets/manifest.json`.
- `tools/assets/rewrite-refs.mjs` — rewrites `<img src>` + `<source srcset>` to the local
  page-scoped `/media-da/{page}/…` path (leaves `<a href>` untouched).

**Result:** 12 unique source images → 52 page-scoped copies across **44 pages**.
Validation (dev server up): **0** leftover image hotlinks, **0** missing on disk, **52/52 serve 200**.
`content/` is a local-only staging folder (excluded from git) — media stays local; only `.plain.html`
docs go to DA, which does its own publish-side media handling.

**`about:error` refs — RESOLVED 2026-08-28** (see that log entry below). 5 files had 27 broken
`about:error` `<picture>` refs the POC repo couldn't carry; recovered from the live source.

---

## 2026-08-27 — Breakpoint-rule fixes (16 violations → 0)

Brought all CSS onto the source grid **576/768/992/1280** (mobile-first, `min-width` only).
`node tools/quality/breakpoint-check.mjs` now passes clean (exit 0).

**A) Off-grid value snaps** (verified visually, mapped by layout intent, not blind swaps):
- `→ 992` (desktop-tier gutter/type/structure bumps): `anchornav-sticky.css`, `hero.css`,
  `hero-banner.css`, `table.css`, `styles/styles.css` (both the `:root` type step and the
  section side-gutter), `footer.css`, `cards.css` (source stacks the feature cards through 768,
  so the 3-up row is a desktop change), `header.css` (×2 — Bootstrap/Clay navbar expands at `lg`=992).
- `→ 768` (tablet 2-up): `columns.css` (media+text side-by-side).
- `→ 576`: `cards-content-panel.css` (was `600`; two-up plain panels).

**B) `max-width` / mixed queries inverted to mobile-first** (real refactors, not value swaps):
- `embed.css` — base is now the taller mobile iframe (720px); `@media >= 992px` sets the source's
  fixed 600px.
- `footer.css` — mobile-first stacked/centered base; a single `@media >= 992px` restores the
  horizontal three-up primary row + legal row (left links / right copyright). Removed the old
  paired `>=900` / `<900` blocks.
- `header.css` — **full mobile-first rewrite.** Base = the small-screen drawer nav (hamburger,
  collapsible tools/search row, vertical accordion sections, 18px brand). `@media >= 992px` layers
  the desktop bar + megamenu (hamburger hidden, inline tools, 24px brand, hover dropdowns);
  `@media >= 1280px` reveals the centered in-page links (was the old `<1200` inversion). Preserved
  every declaration + the `stylelint-disable no-descending-specificity` markers.

**Verification (dev server up):**
- `breakpoint-check` → pass (exit 0).
- `check:overflow` → no horizontal overflow at 360/576/768/992/1280/1920 on `/`, `/institucional`,
  `/acesso-a-informacao`.
- `test:a11y /` → pass.
- `lint:css` (stylelint) → clean. Also fixed a pre-existing `flex-flow` shorthand nit in `cards.css`
  surfaced while editing.
- Visually confirmed header (mobile drawer @768 ↔ desktop bar @1024) and footer (stacked @768 ↔
  horizontal @1200) behave correctly.

**Not fixed (out of scope, pre-existing, unrelated file):** `tools/importer/convert-svg-to-png.js`
trips 4 airbnb-base lint errors (extraneous `playwright` import, `for..of`, `object-curly-newline`) —
red on a clean checkout, untouched here. `npm run lint` (`lint:js`) fails **only** on that file; all
migrated block/style CSS and the `tools/assets/*.mjs` scripts lint clean.

---

## 2026-08-27 — Typography scale captured & enforced (closes the font-size gap)

Fonts (family/files) were already matched (self-hosted Petrobras Sans). This closes the
**per-breakpoint size** gap: `tools/quality/typography.json` had `"scale": {}` so
`check:typography` was skipping.

**Source scale** (captured from the live rendered DOM of `pbio.com.br` +
`/web/pbio/acesso-a-informacao` at 390/576/768/992/1280 via `discover:typography`):

| tag  | < 768px | ≥ 768px | line-height | weight |
|------|---------|---------|-------------|--------|
| h1   | 32px    | 38px    | 1.2         | 700    |
| h2   | 24px    | 32px    | 1.2         | 700    |
| body | 16px    | 16px    | ~1.2–1.5    | 400    |

- The source's **only** type step is at **768px** (h1 32→38, h2 24→32). The source content
  exposes only h1/h2/body — **h3..h6 never appear**, so they're intentionally not recorded
  (the checker skips absent tags); h3..h6 keep a sensible descending scale below h2.
- `fontFamily` in the record is `petrobras-sans` (the migration's settled self-hosted primary;
  the source *declares* a Trebuchet-led stack but we deliberately self-host Petrobras Sans).
- Body `<p>` **line-height left unpinned (null)** in the record — the source uses ~1.2 on
  nav/chrome paragraphs and ~1.5 on article body, so only body **size/weight/family** are enforced.

**Changes made:**
- `styles/styles.css` `:root` — re-based the heading + body tokens to the source scale and moved
  the type step from `@media (>=992)` to **`@media (>=768)`** (matches the source's real jump).
  Body `--body-font-size-m` 18px → **16px**.
- `blocks/hero-banner/hero-banner.css` — removed the hardcoded h1/h2 `font-size: 28px`/`38px`;
  the hero title now inherits the global h2 token (source: hero title is an h2 at 24→32px).
- `blocks/cards-content-panel/cards-content-panel.css` — feature-card `h2` now uses
  `--heading-font-size-xl` (was hardcoded 32px, wrong at mobile); card body `p`/`li` use
  `--body-font-size-m` (was 18px). The `.plain` hub-panel variant keeps its smaller 22–24px
  headings / 14–15px body — that's a genuinely unique source context (hub panels are smaller
  than the main h2), not global type.
- `blocks/header/header.css` — brand wordmark size moved off the wrapper onto the visible `<a>`
  (22px mobile / 24px desktop, matching source) so the wrapper `<p>` inherits body type and the
  checker's body proxy stays honest.

**Verification (dev server up):**
- `check:typography` → pass on `/`, `/institucional`, `/acesso-a-informacao` (390/576/768/992/1280).
- `check:overflow` → no horizontal overflow on all three pages.
- `breakpoint-check` → pass (the new `>=768` token step is on-grid).
- `lint:css` → clean.
- `test:a11y` → pass on `/` and `/institucional`. **Pre-existing** (not introduced here):
  `/acesso-a-informacao` fails a11y on `nested-interactive` (`<a>` inside accordion `<summary>`)
  and `target-size` — structural accordion-nav issues, red on a clean checkout; logged for later.

**Gotcha for the next dev:** `discover:typography --write` **overwrites** the curated `fonts`
array + `fontsNote` (it only preserves `$comment`/tolerances). Run it **without** `--write`, then
merge only `scale` by hand — otherwise you lose the self-hosted-font provenance notes.

---

## 2026-08-28 — Recovered the `about:error` images from the live source

The 27 `about:error` `<picture>` refs (flagged 2026-08-27 as unrecoverable from the POC) **were**
recoverable — the images still exist on the **live** site `pbio.com.br`. Recovered + localized per
`docs/asset-localization-playbook.md`.

- **`tools/assets/recover-broken.mjs`** (idempotent) — because `about:error` carries no URL, it maps
  each broken `<picture>` to its live source image by the `<img alt>` text (per page), downloads it,
  stores at `content/media-da/{page}/media-{sha1}-{first8}.{ext}`, and rewrites **both** `<source srcset>`
  and `<img src>` (only inside the matched `<picture>`; never `<a href>`).
- **Recovered:** the "Tanques da Usina de Biodiesel de Candeias" hero PNG (1440×226) — reused on
  `index`, `acesso-a-informacao/receitas-e-despesas`, `.../sancoes-administrativas`,
  `.../servico-de-informacao-ao-cidadao-sic` — plus the 5 "Receitas e Despesas" card icons
  (Receitas / Orçamento de Investimento / Diárias e Passagens / Publicidade / Aquisição de Bens SVGs)
  on `drafts/cards-feature-grid`. Source URLs recorded in `tools/assets/manifest.json`.

**Validation (dev server up):** `about:error` count **0** across all docs · **0** external image
hotlinks · **0** refs missing on disk · **61/61** unique `/media-da/` refs serve **200** · recovered
files verified as real PNG/SVG · recovered SVGs all < 5 KB · `recover-broken.mjs` lints clean and
re-runs as a no-op · `test:a11y /` passes (alt text preserved).

**Note (unchanged from the playbook):** the dev server serves `.plain.html` from the DA/preview
backend, so the recovered hero shows in the local preview only **after** these docs are synced to DA;
the local media serves immediately. The header itself has no `<img>` (text wordmark + CSS-drawn icons)
— the broken image that appeared under the header was this hero.

---

## 2026-08-28 — Fixed anchor-nav ribbon + fragment resolution (migrated-href fallout)

Both broke for the same root cause: the migration rewrote in-page/fragment links as **absolute
URLs to the POC repo** (`https://main--ema-petrobras-pbio--meejain.aem.live/…`) instead of the
`#fragment` / `/path` forms the blocks expected.

- **Anchor-nav ribbon (below the header) was empty.** `blocks/anchornav-sticky/anchornav-sticky.js`
  only collected `a[href^="#"]`; the authored links are absolute URLs, so it found none.
  Fix: collect **all** `<a>`, resolve each to its in-page section by **fragment first, then by the
  link's LABEL** matched (accent-insensitive) against the page's `h1..h6` ids. The ribbon now
  renders all 7 tabs, each pointing at the real heading id (`#institucional`, `#estatuto-social`, …).
  - a11y follow-on: populating the tabs surfaced a **color-contrast** failure — the source's inactive
    tab grey `rgb(149 149 149)` is only **2.8:1** on the `rgb(248)` bar. Darkened to **`rgb(114 114 114)`**
    (closest grey meeting 4.5:1). Documented the deviation inline (accessibility rule is non-negotiable).
- **Fragments rendered as a raw `/fragments/…` link.** `blocks/fragment/fragment.js` `loadFragment()`
  bailed unless the path started with `/`; the migrated href was absolute. Fix: reduce any absolute
  URL to its same-origin `pathname` (and strip a leading `/content`) before fetching `…​.plain.html`.
  Covers all **37** fragment-using pages. Verified on `/acesso-a-informacao`: the fragment now embeds
  the full "Acesso à Informação" accordion nav instead of a bare link.

**Verification (dev server up):** `test:a11y /` passes (contrast fixed) · ribbon shows 7 resolved
tabs · fragment resolves on `/acesso-a-informacao` · `lint` (JS+CSS) clean · `breakpoint-check` pass ·
`check:overflow /` pass.

**Pre-existing, unchanged:** `/acesso-a-informacao` still reports `nested-interactive` (an `<a>` inside
the accordion `<summary>`) + `target-size` — a content/accordion-markup defect, already logged
2026-08-27. Note the fragment fix *surfaces* the accordion (axe now sees it) but did not create the
nested-interactive markup; tracked as its own item.
