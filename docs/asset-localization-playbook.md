# Asset Localization Playbook (cross-repo / external images → local `media-da`)

> **Use this when:** migrated `.plain.html` pages reference images that live on a
> *different* repo or an external site (e.g. `https://main--OTHER--OWNER.aem.live/media_<hash>.jpg`,
> or `https://source-site.com/.../hero.jpg`), and you need those images downloaded
> **locally** so they render in the preview window — while keeping DA uploads clean
> (only the `.plain.html` goes to DA; media stays local).

This is the validated strategy for the Petrobras migration. It was hard-won — the
rules below are exact; deviating from them re-introduces broken images.

---

## The model (why this works)

- The dev server serves the **`content/`** folder at the site root. So a file at
  `content/media-da/{page}/foo.jpg` is served at **`/media-da/{page}/foo.jpg`**.
- The `.plain.html` references images by that same relative path → they render in
  preview **because the file physically exists under `content/media-da/`**.
- `content/media-da/` is a **LOCAL-ONLY staging folder**. On DA upload you push only
  the `.plain.html` docs; the media-da folder "goes away" on the DA side (DA does its
  own publish-side media handling).

**Two serving paths — remember the split:**

| What | Served from | Note |
|---|---|---|
| Image files under `content/media-da/…` | Local files (dev server) | This is what makes previews show images |
| `.plain.html` docs | The **preview/DA backend**, *not* your local file | Local doc edits don't appear in preview until synced to DA |

---

## Non-negotiable rules

1. **Storage location.** Download every image to
   `content/media-da/{page}/media-{sha1}-{first8}.{ext}`
   - `{page}` = the doc slug (`index`, `nav`, `footer`, `drafts/landsberg-hero`, …)
   - `{sha1}` = SHA-1 of the downloaded bytes; `{first8}` = first 8 chars of that sha1
   - Wrong folder (e.g. `tools/…`, `drafts/…`) ⇒ **404**. Only `content/media-da/…` is served.
2. **Reference form.** In the `.plain.html`, set **both** `<source srcset>` **and**
   `<img src>` to the **same relative path**: `/media-da/{page}/media-{sha1}-{first8}.{ext}`.
   - Do **NOT** use `https://content.da.live/{org}/{repo}/.{page}/…` — that absolute form
     makes the DA editor treat the image as external and **re-localize** it (appends a
     3rd hash like `-f368a54f`), which breaks it (`about:error`).
3. **Never upload `content/media-da/` to DA.** Push only the `.plain.html`. DA handles
   publish-side media itself.
4. **Only rewrite `<img>`/`<source>` image URLs.** Leave `<a href>` page links alone —
   internal-link rewriting is a separate concern, and genuinely-external links stay absolute.
5. **Never hand-upload media to DA or precompute DA's own hash names.** DA's hashing
   can't be reproduced offline and fighting the editor is what caused every earlier break.
   Keep media purely local; let DA localize on its side.

---

## The prompt (copy/paste to an LLM)

```
TASK: Localize cross-repo/external image assets in migrated EDS pages.

CONTEXT
- Migrated page(s) exist as .plain.html under content/ (e.g. content/index.plain.html).
- Their images point at a DIFFERENT repo or external site.
- Goal: download images LOCALLY so they render in preview, keep DA uploads doc-only.

FOLLOW docs/asset-localization-playbook.md EXACTLY. Key rules:
1. Store each image at content/media-da/{page}/media-{sha1}-{first8}.{ext}
   ({page}=doc slug, {sha1}=SHA-1 of bytes, {first8}=first 8 chars). This is the ONLY
   folder the dev server serves at /media-da/{page}/... — wrong folder = 404.
2. In the .plain.html set BOTH <source srcset> AND <img src> to the SAME relative path
   /media-da/{page}/media-{sha1}-{first8}.{ext}. NEVER content.da.live/.{page}/ (that
   makes the DA editor re-localize and break the image).
3. content/media-da/ is LOCAL-ONLY. On DA upload push only the .plain.html docs.
4. Rewrite ONLY <img>/<source> image URLs; do not touch <a href> links.
5. Do NOT hand-upload media to DA or precompute DA hash names.

STEPS (build/reuse a tools/assets/*.mjs script — never hand-edit content/):
1. Scan target .plain.html; extract unique image URLs (src+srcset). Report counts.
2. Download each (use browser-like UA/Referer or a headless browser if the source 403s
   plain curl). Verify each is a real image (type + byte size), not an error page.
3. Compute media-{sha1}-{first8}.{ext}; write to content/media-da/{page}/.
4. Rewrite the .plain.html so src AND srcset use /media-da/{page}/<name>. Zero original
   hotlinks should remain.
5. VALIDATE and PASTE actual output:
   - every ref has a file on disk (0 missing),
   - dev server serves each: curl -s -o /dev/null -w "%{http_code}" \
       http://localhost:3000/media-da/{page}/<name>   -> expect 200,
   - no source-repo image hotlinks remain in the docs.
6. Report a table: page | #images | all-serve-200? | leftover hotlinks?

GOTCHAS
- Dev server serves .plain.html from the PREVIEW/DA backend, NOT the local file; local
  doc edits show only after DA sync. But local content/media-da/ IMAGES serve directly —
  that's what makes them appear in preview.
- Idempotent: re-running must not duplicate or corrupt anything.
```

---

## Reference tooling (already in this repo)

- **`tools/assets/fetch-assets.mjs`** — scans the `content/*.plain.html` for source
  hotlinks, downloads each into `content/media-da/{page}/media-{sha1}-{first8}.{ext}`,
  and writes `tools/assets/manifest.json` (`originalUrl` → `daPath`, sha1, page, bytes).
- **`tools/assets/rewrite-refs.mjs`** — rewrites the doc image refs to `/media-da/{page}/…`.
- Re-run either with `node tools/assets/<script>.mjs`. Idempotent.

## Validation checklist (paste real output — don't assert from memory)

```bash
# 1. every ref has a local file (repeat per page)
for p in index nav footer; do
  for ref in $(grep -oE "/media-da/$p/media-[a-f0-9-]+\.[a-z]+" content/$p.plain.html | sort -u); do
    [ -f "content$ref" ] || echo "MISSING content$ref"
  done
done

# 2. dev server serves them (expect 200)
curl -s -o /dev/null -w "%{http_code}\n" \
  "http://localhost:3000/media-da/index/media-<sha1>-<first8>.jpg"

# 3. no source-repo image hotlinks remain
grep -oE '(src|srcset)="https?://[^"]*"' content/*.plain.html | grep -iE '\.(jpg|png|webp|svg)' || echo "clean"
```
