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
- **Tokens:** _colours, spacing, radius, shadows — TODO. **Type scale** (h1..h6/body size + line-height per breakpoint) recorded in `tools/quality/typography.json` — `scale` still to be captured from the live DOM via `npm run discover:typography` (needs Playwright)._ → `typography-system`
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

- [ ] Fix the 16 pre-existing breakpoint-rule violations (see log 2026-08-28) — migrate off `900px`/`600px` and invert `max-width` queries to the `576/768/992/1280` grid.
- [ ] Measure the source grid's container/gutter/gap from the live DOM; build `.grid-12` + `--grid-gap`.
- [ ] Run `npm run check:overflow` once the dev server is up (needs `npm install` for Playwright).
- [ ] Confirm the `package.json` dependency pins (guardrail copy set `stylelint` 17.4.0 / `@babel/eslint-parser` 7.28.6).
- [ ] Run `npm run discover:typography -- https://pbio.com.br/ --write` (Playwright) to capture the per-breakpoint h1..h6/body scale, then `npm run check:typography` to validate parity across viewports.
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
