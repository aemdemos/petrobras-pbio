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

---

## 2026-08-28 — Header a11y widgets + download-icon treatment across buttons

**Header first-row widgets (A+/A- zoom, brightness/contrast toggle).** Verified against the
source — they render and function: A+ steps body font 14→…→22px, A- down to a 12px floor, and the
brightness toggle flips `body.high-contrast-active` (dark mode). Added the one missing piece: an
`.nav-contrast-toggle.active` state that inverts the half-circle brightness icon to **white** so it
stays visible on the darkened header when contrast mode is on.

**Download icon across buttons (the main item).** The source shows a cyan download glyph before every
document link, and on hover the whole control animates into a light-blue pill (`padding 5px 20px`,
`border-radius 500px`, bg `#9eecff`, link text → white). Fixes so this is uniform everywhere:
- **`cards-content-panel.js`** — the icon was missing on the homepage cards ("Escritura de
  Constituição", "Link Estatuto Social", etc.). Root cause: detection only matched `\.pdf`/`download=true`,
  but migrated hrefs are slugified to a trailing **`-pdf`** under `/assets/documents/`. Broadened the
  test to also match `/documents/` paths and `-pdf|-docx|…` suffixes. All 3 homepage download links now
  show the icon; hover pill confirmed (`5px 20px` / `500px` / `#9eecff` / white text).
- **`cards-content-panel.css`** — download link font 18px → `var(--body-font-size-m)` (source `link-md`).
- **`downloads-link.css`** — gave the item the same source pill-hover (was only a color swap), so the
  standalone downloads-link block matches the other two treatments.
- Consistency note: the three download decorators now behave identically — the global
  `templates/default-template` `institucional-download-link` (standalone doc links in default content),
  the `cards-content-panel` block, and the `downloads-link` block. The template intentionally skips
  links inside those blocks so icons are never doubled.

**a11y fix (download-related, was pre-existing):** `downloads-accordion` created a disabled download
`<a>` with no href carrying `aria-label`/`aria-disabled` → axe `aria-prohibited-attr` (an hrefless
anchor has no link role). Added `role="link"` while disabled (removed once an href is set). This was
failing on `/outras-informacoes` on a clean checkout; now passes.

**Verification (dev server up):** widgets function (font zoom + contrast) · all download links show the
icon + source pill hover · `breakpoint-check` pass · `lint` (JS+CSS) clean · `check:overflow /` pass ·
`test:a11y` passes on `/` and `/outras-informacoes`.

---

## 2026-08-28 — Header a11y widgets: fix zoom (scale all) + high-contrast (readable, not all-black)

The A+/A- and brightness widgets were present but their *behavior* didn't match the source.

**Zoom (A+/A-) now scales the whole page, not just a few elements.** Old impl set
`body { font-size }`, which only affected text sized in `em`/inherited — headings, card bodies,
download links, ribbon, etc. are fixed `px`, so they didn't grow ("worked on only a few"). New
impl (`blocks/header/header.js`) drives a `--a11y-font-scale` custom property on `<html>` (1.0 →
1.5, 0.8 floor, 10% steps) and `styles/styles.css` applies it as **`zoom` on `main` + `footer`**,
so every element scales uniformly (verified: h2 render height 38→46→50px, cards/links/ribbon all
grow). Matches the source, where A+ enlarged every text element.

**High-contrast no longer goes "completely black" (unreadable).** The source forces white text on a
dark background across ALL content (`.high-contrast-active div { color:#fff; background:#010101 }`).
Our old rule only whitened an *enumerated* set of `main` elements, so anything not listed (card
bodies, download links, ribbon tabs, plain-panel CTAs, `.small` eyebrows, spans) stayed dark →
black-on-black. Rewrote `body.high-contrast-active` in `styles.css` to broadly set dark bg + white
text on `main` and its `div/section/article` + all text tags (`p,li,span,strong,em,small,td,th,
label,h1..h6,a`). Added block-scoped HC overrides where a block's own color rule outranks the global
one: `cards-content-panel` (download link + plain-variant CTA links + eyebrow) and `anchornav-sticky`
(ribbon tabs). Verified in HC: ribbon tabs, download links, card bodies, headings, paragraphs, and
hub-page CTAs all render white/legible on the dark background.

**Verification (dev server up):** zoom scales main+footer (rect grows, clamps 0.8–1.5) · HC text all
white/legible on `/` and `/acesso-a-informacao` · `lint` (JS+CSS) clean · `breakpoint-check` pass ·
`check:overflow /` pass · `test:a11y /` pass. (`/acesso-a-informacao` still reports the pre-existing
accordion `nested-interactive`/`target-size` from 2026-08-27 — unrelated to this change.)

---

## 2026-08-28 — Anchor-nav ribbon now sticks below the fixed header

The ribbon was `position: sticky; top: 0`, but the header is `position: fixed; top: 0; height: 76px`,
so on scroll the ribbon pinned to the viewport top and slid **behind** the header (invisible).
Fixed in `blocks/anchornav-sticky/anchornav-sticky.css`: `top: 76px` (header row height) and
`z-index: 90` (below the header's 100 so it tucks under the header edge).

**Verification (dev server up):** scrolled to y=600 — header occupies 0–76px, ribbon pins at 76–124px,
no overlap. Also holds when zoomed (A+ ×2 → scale 1.2): ribbon pins at ~91px, still below the header,
not hidden. `lint` (CSS) clean · `breakpoint-check` pass · `check:overflow /` pass · `test:a11y /` pass.

---

## 2026-08-28 — Site documents downloaded, normalized & links rewritten (assets/docs/)

Downloaded every document (PDF/DOCX) linked from the **non-draft** content pages into a new
**`assets/docs/<page-path>/`** tree, with EDS-normalized filenames, and rewrote each page's
`<a href>` to the local path. Drafts pages were intentionally skipped (per request).

**Tooling:** `tools/assets/fetch-docs.mjs` (idempotent). Because the migrated `.plain.html` hrefs are
slugified (`…/assets/documents/{a}/{b}/nome-do-doc-pdf`) and the POC repo 404s for them, the real
files come from the **live source** `https://pbio.com.br`. The script fetches each live page, extracts
the real download URLs (numeric-folder form `…/documents/{a}/{b}/Real Name.pdf/{uuid}` **and** the
`/documents/d/pbio/{slug}` alias form, incl. relative hrefs), and matches a migrated href to a live
URL by `{a}/{b}/slug(filename)` with a fuzzy Levenshtein fallback (≥0.85) that absorbs the
slugifier's accent-drop (e.g. `exerc-cio` ↔ `Exercício`) and double extensions (`…-docx-pdf` ↔
`….docx.pdf`). Records → `tools/assets/docs-manifest.json`.

**Naming convention (EDS-friendly):** lowercase ASCII, hyphen-separated, accents stripped, no spaces
or special characters, real served extension (`.pdf`/`.docx`). Segregated by the owning page's URL
path, e.g. a doc under `institucional/auditoria` → `assets/docs/institucional/auditoria/<name>.pdf`.

**Result:** **366 documents (~1.1 GB)** downloaded and **366 links rewritten** across 12 page folders:

| # | folder |
|---|--------|
| 185 | assets/docs/institucional/orgaos-estatutarios/ |
| 83 | assets/docs/outras-informacoes/ |
| 52 | assets/docs/institucional/relatorios-anuais-e-informacoes-financeiras/ |
| 14 | assets/docs/cartas-de-governanca-e-politicas-publicas/ |
| 12 | assets/docs/institucional/auditoria/ |
| 6 | assets/docs/demonstrativos-de-quadro-de-pessoal-e-acordos-coletivos/ |
| 3 | assets/docs/institucional/ · assets/docs/index/ · assets/docs/acesso-a-informacao/institucional/ · assets/docs/acesso-a-informacao/empregados-publicos/ (3 each) |
| 1 | assets/docs/institucional/licitacoes-contratos-e-aquisicao-de-bens/ · assets/docs/acesso-a-informacao/institucional/sobre/ |

**Full per-document record:** `docs/downloaded-documents.md` (name ← original source name) and
`tools/assets/docs-manifest.json` (adds originalHref, sourceUrl, bytes per record).

**14 links NOT downloaded (non-draft) — genuinely unavailable on the public live source:**
- **7** `outras-informacoes` *Tabela Salarial 2024* PDFs — the live site replaced them with
  differently-named **2025** versions; the 2024 originals no longer exist.
- **2** external `transparencia.petrobras.com.br` links (empresas-impedidas, IN-84-2020) — genuinely
  third-party; correctly left as external links.
- **2** `formularios_de_solicitacao_de_informacao.zip` (SIC pages) — hosted on transparencia, folder
  not present on the live SIC pages.
- **2** `demonstrativos` links pointing at the internal `webserver-…lfr.cloud` staging host (not public).
- **1** `institucional/auditoria` *RAI v.2023* — removed from the live page.
- **1** `empregados-publicos` remuneração `…-1` variant — differently named on live.
These 14 were left as their original hrefs (not rewritten). Drafts pages were skipped by request.

**Note:** `assets/` is **not** git-excluded (unlike `content/`), so the 1.1 GB of docs are currently
tracked in the working tree — decide before committing whether to commit them, add to `.gitignore`,
or upload to DA separately. Git left untouched, per standing instruction.

---

## 2026-08-28 — Moved documents under content/ (not part of code)

Relocated the downloaded documents from a repo-root `assets/` folder to
**`content/assets/docs/`** — alongside `index`, `drafts/`, `media-da/`, etc. Documents are content,
not code, and `content/` is the local-only staging folder served at the site root, so the
`/assets/docs/…` link paths still resolve in preview (same model as `content/media-da/`). No links
needed rewriting (paths are already root-relative `/assets/docs/…`). `tools/assets/fetch-docs.mjs`
updated to write under `content/assets/docs/` (and to skip that folder when scanning). Verified:
366 files present, 0 missing vs the rewritten links, dev server serves them (200 application/pdf),
re-run is a clean no-op. Since it now lives under the git-excluded `content/`, the 1.1 GB is no longer
tracked in the code tree.

---

## 2026-08-28 — Grid/CSS parity audit vs source (coverage + measured geometry)

**Page coverage:** of the 61 URLs in the parity request, **45 are migrated, 15 were never migrated.**
Missing (all under acesso-a-informacao):
`participacao-social` (+ audiencias-publicas, editais-de-chamamento-publico, outras-acoes, ouvidoria),
`perguntas-frequentes`, `servico-de-informacao-ao-cidadao-sic/estatisticas-do-sic`, and 7 under
`receitas-e-despesas` (alienacao-de-bens-imoveis, aquisicao-de-bens, diarias-e-passagens,
orcamento-de-investimento, politica-de-dividendos, politica-de-transacoes-com-partes-relacionadas,
publicidade, receitas). All 45 migrated pages render locally (200).

**Templates:** 9 distinct block signatures; dominant is `fragment + hero-banner` (26 pages — the
"Acesso à Informação" content pages), then hero-banner+anchornav/downloads variants, cards, embed.

**Measured source grid** (live DOM, `tools/quality/grid-parity.mjs`, at 390/768/992/1280). Two
distinct content layouts:
- **Centered-content pages** (index, institucional, cartas, hero+body): content column centers with a
  growing side gutter — e.g. source content L/R ≈ 240/779 @992, 423/884 @1280 (≈460–540px column).
  Our local pages are **close** here (Δleft within ~20–60px at 992/1280; wider at 768 where our body
  fills more of the row). Fixable by adopting the source container width + gutters per breakpoint.
- **⚠ Fragment (side-nav) pages — STRUCTURAL GAP (26 pages).** On the source these use a **256px
  LEFT SIDEBAR** ("Páginas do site" menu) with the breadcrumb + body content in a right column
  (source content starts L≈333 @768, L≈428 @992, L≈692 @1280). **Our migration stacks that nav
  fragment ABOVE the content** (full-width), so content starts at the far left (L≈16–452) and the
  whole page geometry differs from the source by hundreds of px at every desktop breakpoint. This is
  a layout-MODEL difference, not a grid-unit tweak — the fragment/section needs a 2-column
  (sidebar + content) desktop layout to match.

**Tooling added:** `tools/quality/grid-parity.mjs` — measures source-vs-local content-box geometry
per breakpoint for representative pages (measurement report, not a pass/fail gate).

**Status / next:** grid geometry is now measured. Building the shared `.grid-12`/`--grid-gap`
utilities + the fragment-page 2-column sidebar layout is the substantive fix and is pending a
go-ahead on the sidebar-layout change (it restructures 26 pages). The centered-content pages are a
smaller container/gutter alignment.

---

## 2026-08-28 — Sidebar-template parity prototype (acesso-informacao-hub)

**Correction:** the left-sidebar layout was NOT missing — `templates/acesso-informacao-hub/`
(JS + CSS) already existed and is wired to 13 pages via `template: acesso-informacao-hub` metadata.
The JS wraps sections into `.aih-layout` grid (`.aih-sidebar` + `.aih-content`); functionality
(fragment accordion nav, links, mobile stacking) is unchanged. This was a **CSS-only geometry tune**.

**Measured source grid (sidebar pages)** — full-bleed row, sidebar flush-left:
- Sidebar appears at **≥1024px** on the source (absent 992/1000/1008, present 1024/1280).
- @1280: sidebar `0–256` (20%), content `461–1208` (right gutter ~72px). @1024: sidebar `0–205`,
  content starts ~376. So sidebar ≈ **20% flush-left**, content starts ≈ **36%**.

**Prototype (acoes-e-programas):** retuned the desktop grid from a centered `300px 1fr`+120px-gap
track to a **full-bleed `20% / 16% gap / 1fr / 5.6% gutter`** grid. Result @1280 near pixel-parity:
sidebar src 0/w256 vs loc 16/w250; content src 461–1208 vs loc 465–1194 (Δ ≤ ~14px). CSS lints clean.

**Breakpoint decision:** source switches the sidebar at 1024, which is off our sanctioned grid
(576/768/992/1280). Per The Breakpoint Rule we gate the sidebar at **992** (closest sanctioned value)
— matches source everywhere except the narrow 992–1024 band (sidebar shows ~32px early there).
Documented deviation; keeps the grid rule intact.

**Rollout pending:** apply/verify the tuned template across all 13 (→ up to 26 once missing pages are
migrated) acesso-informacao-hub pages at 390/768/992/1280, plus the shared `.grid-12` utilities for
the centered-content templates. Tooling: `tools/quality/grid-parity.mjs`.

---

## 2026-08-28 — Hero grid-alignment, sidebar rollout, + 15 missing pages imported

**Hero text aligned to the content grid (acesso-informacao-hub).** On the source the hero
breadcrumb+title share the SAME left grid line as the body content column (e.g. @1728 both start at
635px), not the generic centered-hero offset. Added a template-scoped override so the hero inner
uses the identical 2-col grid as `.aih-layout` (24% / 9% gap / content), placing the hero text in
col 2. Verified: hero↔content Δ=0 @1280, ~2px @1440 (residual ≤25px only above 1440, beyond our
1280 max breakpoint). Generic hero-banner (other templates) untouched.

**Sidebar centered-track fix.** Earlier the sidebar layout had been made full-bleed (I'd measured
only @1280 where the track fills). Corrected to a CENTERED max-width track (~1428px, 72px side
padding) so at wide viewports the sidebar sits with proper gutters, not jammed to the edge. Verified
@1728: sidebar l:150 (src 156), content 621–1578 (src 635–1584) — Δ≤14px. The layout template
(`templates/acesso-informacao-hub/`) already existed and drives all hub pages; this was CSS-only,
no functional/content change.

**Imported the 15 missing pages.** Reused `import-acesso-informacao-hub.bundle.js` via the
excat-content-import `run-bulk-import.js` runner (had to install the marketplace playwright's browser
build 1208 first). Imported: participacao-social (+ audiencias-publicas, editais-de-chamamento-publico,
outras-acoes, ouvidoria), perguntas-frequentes, estatisticas-do-sic, and 8 receitas-e-despesas
children (alienacao-de-bens-imoveis, aquisicao-de-bens, diarias-e-passagens, orcamento-de-investimento,
politica-de-dividendos, politica-de-transacoes-com-partes-relacionadas, publicidade, receitas). All
15/15 saved, 0 failures. **Coverage now 60/60** of the requested list (was 45/60).
- The importer's "content completeness <90%" warnings are a FALSE ALARM here: the metric counts the
  source's cookie banner + sidebar menu + footer (which we intentionally omit) as missing; the actual
  page bodies were captured fully (verified vs source).
- **Assets localized:** `tools/assets/fetch-livemedia.mjs` (new) localized 18 image refs (hero PNG +
  participacao-social card SVGs) from live `pbio.com.br/documents/…` URLs into `content/media-da/…`;
  `fetch-docs.mjs` localized the 1 document link (lista-leiloes). 0 leftover hotlinks, 0 missing on disk.

**Visual verification (the requested check).** Captured 1280px screenshots of all 15 local pages vs
their live source. Confirmed real imports — e.g. `participacao-social` (intro + Ouvidoria/Audiências/
Outras Ações icon subsections) and `orcamento-de-investimento` (intro + the full investment tables,
Programa temático 0035, Ação/Descrição/Aprovado/Realização rows with matching data) render
near-identically to the source. Not empty shells.

**Local-render gotcha:** the dev server (`aem up --html-folder content --prefer-plain-html`) serves
brand-new local pages under the **`/content/…` path** (clean paths are proxied from DA and 404 until
synced). So verify new pages at `http://localhost:3000/content/<path>` until DA sync. Restarted the
dev server so it indexed the new files.

**Verification:** lint (JS+CSS) clean · breakpoint-check pass · check:overflow pass at
360/576/768/992/1280/1920 on prototype + new pages. Git left untouched (commit/push is yours).

---

## 2026-08-29 — Auto breadcrumb (URL-derived), content-parity fixes

**Breadcrumb is now auto-generated from the URL — authors no longer maintain it.**
`blocks/hero-banner/hero-banner.js` rewritten: it builds the "Root › … › Current" trail from
`window.location.pathname`, resolving each segment's human label from the site nav
(`/nav.plain.html`, path→label map, cached), always prepending "Petrobras Biocombustível" → `/`.
Last crumb is plain text; ancestors are links; separator " › " — matching the source markup and its
content-column placement (unchanged CSS: `.hero-banner-breadcrumb`, aligned to the content grid at
all breakpoints). Any authored breadcrumb paragraph left in content is auto-removed at decorate time
(no duplication — verified). Falls back to a title-cased slug if a label isn't in the nav.
Verified on a 4-level page: `Petrobras Biocombustível › Acesso à Informação › Participação Social ›
Audiências Públicas`.

**Content-parity fixes (importer over-capture).**
- `participacao-social`: the import had wrongly added 3 subsections (Ouvidoria / Audiências Públicas /
  Outras Ações, each with a "card saiba mais" SVG). The source page has ONLY the intro heading +
  one paragraph (those three are separate CHILD pages). Removed the extra blocks + authored breadcrumb.
- `perguntas-frequentes`: removed placeholder cruft ("Pergunta 1/Resposta 1, Pergunta 2/Resposta 2")
  not present on the source (source = intro paragraph + FalaBR link only) + authored breadcrumb.
- Audited all acesso-a-informacao pages for the same pattern (extra content h2s / "card saiba mais"):
  no other over-captures — the remaining multi-h2 pages (acesso-a-informacao, receitas-e-despesas,
  servico-…-sic hubs) are legitimate section-card landing pages that match the source.
- `outras-informacoes` contains a "Lorem ipsum" block — verified this **also exists on the live
  source** (an unfinished block there), so it's correct parity; left as-is.

**Verified:** hero-banner JS lints clean · breakpoint-check pass · participacao-social now renders
just the intro (1 h2, 1 para, 1 auto-breadcrumb) matching source. (a11y on hub pages still reports the
pre-existing accordion `nested-interactive`/`target-size` from the sidebar `<a>`-in-`<summary>` — not
introduced here.) Git left untouched.

**Note on authored breadcrumbs in existing content:** the decorate step strips them at render, so the
~45 older pages' stored breadcrumb paragraphs are harmless; new pages simply omit them. Not bulk-edited.

---

### 2026-08-30 — Header desktop positioning made pixel-perfect to source

**Problem (user, comparing @1728px):** items in the desktop header were not aligned to the source —
the brand sat far from the left edge, and the search bar was noticeably narrower than the source.

**Root cause:** our `header nav` (desktop `@media (width >= 992px)`) was capped to a **centered
`max-width: 1296px` track**, which at 1728px produced ~216px side gutters — so the brand started at
x=216, not the source's 72. Separately the search pill was `220px` (and `content-box`, so its rendered
box was even more off), vs the source's **373px** total box.

**Source geometry (measured on live pbio.com.br from the rendered DOM):**
- The header is **NOT** a centered capped track — it spans full width with a **fixed, asymmetric side
  gutter: 72px left / 93px right** (brand left = 72 at both 1280 and 1728; search right-gutter ≈ 93).
- Search pill is **373px** (border-box) at wide desktop (@1728), and is **fluid** — the source shrinks
  it on narrower desktops (~195px @1280) rather than letting it overflow.

**Fix (`blocks/header/header.css`, desktop block):**
- `header nav`: `max-width: none; padding: 0 93px 0 72px;` (was `max-width: 1296px; padding: 0 24px`).
- `header nav .nav-search`: `flex: 0 1 373px; width: 373px; max-width: 373px; min-width: 0;` and added
  `box-sizing: border-box` to the base `.nav-search` rule so 373 is the *total* box (was content-box →
  399). The `flex: 0 1` + `min-width:0` reproduces the source's fluid shrink so it never overflows.
- `header nav .nav-tools`: `flex: 0 1 auto; min-width: 0;` so the tools cluster can shrink with search.

**Verified (migrated vs source):**
| viewport | brand left | search width | search right | right gutter | h-overflow |
|---|---|---|---|---|---|
| 1728 | 72 (src 72) ✅ | 373 (src 373) ✅ | 1635 (src 1635) ✅ | 93 (src 93) ✅ | none |
| 1280 | 72 ✅ | 267 (fluid, src shrinks too) | — | 93 ✅ | none |
| 992  | 72 ✅ | 362 (fluid) | — | 93 ✅ | none |

**Gate:** `npx stylelint blocks/header/header.css` clean · `npm run lint` (only pre-existing errors in
`tools/importer/convert-svg-to-png.js`, untouched here) · `breakpoint-check` pass · `check:overflow` on
the publicidade page pass at 360/576/768/992/1280/1920 · visual confirmed @1728. Git left untouched.

---

### 2026-08-30 — Header accessibility toolbar (A+/A- pill + contrast) matched to source

**Problem (user, @1728px):** the A+/A- font-size control and contrast toggle looked different from the
source — most obviously the source pill has a **vertical divider line between A+ and A-** (ours had
none), the pill/buttons were smaller, and the spacing to neighbours was tighter.

**Source spec (measured on live pbio.com.br @1728 from the rendered DOM):**
- Pill: 121×24px, 1px `rgb(215,215,215)` border, fully rounded. Each button ~59px, label 16px, black
  text (only the *active* zoom direction fills grey `rgb(149,149,149)`).
- Divider: a dedicated `<div class="division">` = **1px × 16px** `rgb(215,215,215)` line, centered
  vertically between the two buttons (an inset line, NOT a full-height border).
- Contrast toggle: 24×24 half-filled circle.
- Gaps: **32px** pill→contrast, **54px** contrast→search.

**Fix (`blocks/header/header.css`):**
- `.nav-font-pill`: height 32→26; `.nav-font-btn`: `min-width` 36→58, padding `0 10`→`0 12`,
  `font-size` 14→16, added `position: relative`.
- Added `.nav-font-decrease::before` — the 1px×16px centered grey divider (was entirely missing).
- `.nav-accessibility` gap 12→**32px** (pill→contrast).
- Desktop `.nav-tools` gap 16→**54px** (contrast→search).

**Verified (migrated vs source @1728):** pill 118 (src 121) · button 58 (src 59) · divider 1×16 grey ✅ ·
label 16px ✅ · gap pill→contrast 32 ✅ · gap contrast→search 54 ✅ · contrast 24×24 ✅ · search 373×40
@1262 ✅ · no h-overflow.

**Gate:** `stylelint blocks/header/header.css` clean · `breakpoint-check` pass · `check:overflow` pass
at 360/576/768/992/1280/1920 · visual confirmed @1728 (divider now present, proportions match). Git
left untouched.

---

### 2026-08-30 — Header top-menu font size + right-grouping matched to source

**Problem (user, @~1720px):** widgets differed in position/dimension/font. Full side-by-side
measurement showed the pill/contrast/search already matched the source to the pixel, but the **top
menu** (Portal Institucional / Acesso à Informação) was wrong on two counts:
- font-size 14px vs source **20px** (line-height 30px) — text visibly smaller.
- the menu was **centered** (right edge ~878, then a ~148px gap before the tools), whereas the source
  **right-groups** it against the tools cluster (menu right ~1018, only ~5px to the A+/A- pill).

**Source spec (measured @1720 on the live page):** brand l:72 · menu items 20px/30px, m1 l:629 r:911,
m2 l:943 r:1018, item-gap 32 · gap menu→pill ~5 · pill 121×24 @1023 · contrast 24×24 @1176 · search
373×40 @1254–1627.

**Fix (`blocks/header/header.css`, `@media >= 992px`):**
- `.nav-sections > ul > li > a`: font-size 14→**20px**, line-height 20→**30px**.
- `header nav`: `gap: 0 32px` → **`gap: 0`** (the 32px inter-item gap was spacing the menu away from
  the tools; item-to-item spacing inside the menu is handled by the `ul { gap: 32px }`).
- `.nav-tools`: `margin-left: auto` → **`margin-left: 5px`**. The brand's existing `margin-right:auto`
  now pushes the menu+tools as one right-aligned group, with the source's ~5px menu→pill gap.

**Verified (migrated vs source @1720):** menu 20/30 ✅ · menu right 1021 (src 1018) ✅ · gap menu→pill
5 (src 5) ✅ · pill 1026–1144 (src 1023–1144) ✅ · search 1254–1627 (src 1254–1627) ✅ · brand l:72 ✅ ·
no h-overflow. At 1280 (the edge where the menu first shows): no overflow, menu→pill still 5px, search
fluid-shrinks (source behaves the same).

**Gate:** `stylelint blocks/header/header.css` clean · `breakpoint-check` pass · `check:overflow` pass
360–1920 · visual confirmed @1720. Git left untouched.

---

### 2026-08-30 — Header positioning re-done via the SOURCE's flex model (not a centered grid)

**Key finding (confirmed in source DevTools):** the source header is **NOT a CSS grid** and is **not a
centered capped track**. `pbio.com.br`'s `div.navigation-items` is a **full-width flexbox**:
`display:flex; justify-content:flex-end; width:100%` (1584px wide at ~1720 viewport → 72px gutters).
Our migrated `header nav` was `display:flex` but **capped at `max-width:1296px` centered**, giving
216px gutters — which is why brand/menu/search all sat too far inward. That cap was the root cause.

**Fix (`blocks/header/header.css`, `@media >= 992px`) — positioning only, fonts/pill untouched so the
hover/dropdown behavior stays exactly as baseline:**
- `header nav`: removed `max-width:1296px`; set `max-width:none`, `gap:0`, `padding:0 93px 0 72px`
  (source's asymmetric gutter: 72 left / 93 right). Brand keeps its `margin-right:auto` → pinned left,
  menu+tools group right (mirrors the source `justify-content:flex-end`).
- `.nav-tools`: `margin-left:auto`→`32px`, `flex:0 0 auto`→`0 1 auto` + `min-width:0`, `gap 16→24`.
- `.nav-search`: fixed 220→`flex:0 1 373px; width/max-width:373px; min-width:0` (fluid shrink).
- base `.nav-search`: added `box-sizing:border-box` so 373 is the TOTAL box (was content-box → 399).

**Verified (migrated vs source @1720):** brand left 72 ✅ · search 373×@1254–1627 ✅ · right gutter 93
✅ · no h-overflow. Hover megamenu on "Acesso à Informação" opens correctly (teal accent intact).
At 1280: no overflow, brand 72, gutter 93, search fluid-shrinks (291px) — source behaves the same.
Menu font + A+/A- pill left at baseline (not chased) so dropdown/hover unchanged.

**Gate:** `stylelint blocks/header/header.css` clean · `breakpoint-check` pass · `check:overflow` pass
360–1920 · hover verified · visual confirmed @1720. Git left untouched. Logo positioning kept (good).

---

### 2026-08-30 — A+/A- pill widget dimensions matched to source (divider, height, label)

**Problem (user):** the A+/A- font-size widget looked wrong vs source — smaller, taller, no divider.

**Source spec (measured @1720):** pill 121×24 **border-box**, 1px grey border, fully rounded; each
button 59px; label **16px / weight 600**, black; a **2px × 16px** `rgb(215,215,215)` vertical divider
between A+ and A-; active button fills `rgb(149,149,149)`. Contrast toggle 24×24 (already matched).

**Fix (`blocks/header/header.css`, `.nav-font-*` — self-contained widget CSS, no dropdown/hover
touched):** pill `box-sizing:border-box`, height 32→24; `.nav-font-btn` min-width 36→58, padding
`0 10`→`0 12`, font 14/400 → **16/600**, color→black; added `.nav-font-decrease::before` (the 2×16
grey divider that was missing).

**Verified (migrated vs source @1720):** pill 118×24 (src 121×24) ✅ · button 58 (src 59) ✅ · label
16/600 ✅ · divider 2×16 grey ✅ · no h-overflow. `stylelint` clean · `breakpoint-check` pass ·
`check:overflow` pass 360–1920. Git left untouched.

---

### 2026-08-30 — Header widget font/color polish (search text + A+/A- color)

**Problem (user):** widgets still differed in font/color — A+/A- looked too black; the "Buscar"
search placeholder was much smaller than the source's.

**Source spec (measured @1720):** A+/A- label grey **#373737** (weight 600, 16px); search input/
placeholder **18px** text, input color #373737, placeholder grey **#757575**.

**Fix (`blocks/header/header.css`):**
- `.nav-font-btn` color `rgb(0 0 0)` → **`rgb(55 55 55)`** (source grey, not pure black).
- `.nav-search input` font-size 14 → **18px**; added `::placeholder { color: rgb(117 117 117) }`.

**Verified (@1720):** A+/A- #373737 ✅ · search font 18px ✅ · placeholder #757575 ✅ · no h-overflow.
`stylelint` clean · `breakpoint-check` pass · `check:overflow` 360–1920 pass. Dropdown/hover untouched.
Git left untouched.

---

### 2026-08-30 — Brightness (contrast) toggle rebuilt as source's two-circle glyph

**Problem (user):** the brightness widget was a single ring; the source is TWO concentric circles —
an outer ring with a smaller half-filled inner circle inside (visible gap between them).

**Source structure (DevTools):** `.high-contrast-icon` = 24×24 outer ring (1px `--color-neutral-500`
≈ #757575, 50% radius) containing a separate `.inner-circle` 16×16 half-filled #373737 (an inline SVG
with `<circle r=32>` outer + `<circle r=15.5 stroke=white>` inner + half-fill path).

**Fix (`blocks/header/header.css`, `.nav-contrast-toggle` background SVG):** replaced the single
thick ring (r=10, stroke-width 2 + half fill) with a two-circle glyph in viewBox 0 0 24 24:
outer `circle r=11.5 stroke #757575 sw=1`, inner `circle r=8 stroke #373737 sw=1`, plus the inner
right-half fill `path M12 4 A8 8 0 0 1 12 20 Z #373737`. `.active` variant uses the same two circles
in white for high-contrast mode.

**Verified (@1720):** toggle now shows outer ring + inner half-filled circle matching source; 24×24
box unchanged. `stylelint` clean · `breakpoint-check` pass · `check:overflow` 360–1920 pass. Dropdown/
hover untouched. Git left untouched.

---

### 2026-08-30 — Brightness toggle + search magnifier refined to source

**Problem (user):** brightness glyph still differed — the ring gap and the filled half were wrong;
the search magnifier was too light.

**Fixes (`blocks/header/header.css`):**
- `.nav-contrast-toggle`: instead of drawing both circles in one SVG, mirror the source DOM — the
  BUTTON is now the outer ring (`border:1px solid #757575; border-radius:50%; box-sizing:border-box`,
  24×24), and the background SVG is just the 16px inner circle (viewBox 0 0 16, `circle r=7` + a
  **left-half** fill `path M8 1 A7 7 0 0 0 8 15 Z`). This gives the real ~3px ring→inner gap and puts
  the dark half on the LEFT, matching source. `.active` mirrors it in white (border + inner).
- `.nav-search-submit`: magnifier stroke `#373737`→**`#6B6C7E`** (source Clay 'search' colour) and
  `background-size:22px` so it reads slightly bolder like the source.

**Verified (@1720):** toggle 24×24, 1px #757575 ring, 16px inner left-half fill, visible gap ✅ ·
magnifier #6B6C7E ✅ · no h-overflow. `stylelint` clean · `breakpoint-check` pass · `check:overflow`
360–1920 pass. Dropdown/hover untouched. Git left untouched.

---

### 2026-08-30 — Brightness inner circle: complete dark ring + solid half (was missing outline)

**Problem (user):** the inner circle had no full black border — only a filled half showed; the empty
half's ring was too faint to read (1px stroke on a 16px circle).

**Root cause (confirmed by enlarging our glyph 8×):** inner SVG used `circle r=7 stroke-width=1` — the
outline all but vanished on the unfilled half, so it didn't look like a complete bordered circle.

**Source structure (DevTools):** `.high-contrast-icon` outer 24px ring; `.inner-circle` 16px with
`.left`/`.right` halves — a full-outline circle with one half solid.

**Fix (`blocks/header/header.css` `.nav-contrast-toggle`):** inner SVG now `circle r=6.5
stroke-width=1.5` (complete #373737 ring, clearly visible on BOTH halves) + left-half fill
`path M8 2 A6 6 0 0 0 8 14 Z`. `.active` mirrors it white. Outer 24px grey button-border ring
unchanged.

**Verified (enlarged 8×):** full dark ring visible all around + solid left half = proper brightness
half-moon, matching source. `stylelint` clean · `breakpoint-check` pass · `check:overflow` 360–1920
pass. Dropdown/hover untouched. Git left untouched.

---

### 2026-08-30 — Brightness inner circle rebuilt with REAL CSS (SVG stroke was invisible at 16px)

**Why the prior fix looked like "no change":** the inner circle was an inline SVG whose `stroke-width`
(1 → 1.5 in a 16-unit viewBox) rendered sub-pixel once scaled down to the real 16px background — the
outline ring effectively vanished at actual size (only visible when artificially enlarged). Bumping
the SVG stroke did nothing perceptible on the real header.

**Real fix (`blocks/header/header.css` `.nav-contrast-toggle`):** replaced the background-SVG inner
circle with a `::before` pseudo-element drawn in REAL CSS — a 16px element with `border:1px solid
#373737; border-radius:50%` (the COMPLETE ring, always crisp) and the LEFT half filled via
`background: linear-gradient(to right, #373737 0 50%, transparent 50% 100%)`. `.active` mirrors it in
white. Outer 24px grey button-ring unchanged; button is now flex-centred to hold the pseudo.

**Verified (enlarged 8× AND at real 16px):** full dark ring on both halves + solid left half.
`stylelint` clean · `breakpoint-check` pass · `check:overflow` 360–1920 pass. Dropdown/hover untouched.
Git left untouched.
