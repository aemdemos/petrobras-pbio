#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-continue, no-console --
   Node build-time tooling (not shipped browser code): sequential downloads are
   intentional (be gentle on the source), for..of + continue read clearest, and
   console is the script's UI. */
/**
 * fetch-docs.mjs — download every document (PDF/doc) linked from the migrated
 * content pages, segregating by URL path, and rewrite the page links to the new
 * local /assets/docs/... paths.
 *
 * Why the live source: the migrated .plain.html hrefs are SLUGIFIED
 * (…/assets/documents/{a}/{b}/nome-do-doc-pdf) and the POC repo 404s for them.
 * The real files live on https://pbio.com.br/documents/{a}/{b}/{RealName}.pdf/{uuid}?…download=true.
 * The folder-id pair {a}/{b} is stable across both, so we fetch each live page,
 * collect its real download URLs, and match a migrated href to a live URL by
 * `{a}/{b}/slugify(filename)`.
 *
 * Storage (EDS-normalized names): assets/docs/{page-path}/{eds-name}.pdf
 *   - {page-path} = the owning content page's path (e.g. institucional/auditoria)
 *   - {eds-name}  = lowercase, ASCII, hyphen-separated, no spaces/accents/specials
 * Rewrites each <a href> in content/{page}.plain.html to /assets/docs/{page}/{name}.pdf.
 *
 * Idempotent: existing files of the right size are not re-downloaded; already
 * rewritten links are skipped. Manifest → tools/assets/docs-manifest.json.
 *
 * Usage:
 *   node tools/assets/fetch-docs.mjs                 # all non-draft pages with docs
 *   node tools/assets/fetch-docs.mjs institucional/auditoria [more…]   # specific pages
 */
import {
  readFile, writeFile, mkdir, readdir, stat,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT = path.join(ROOT, 'content');
// Docs live UNDER content/ (a local-only staging folder served at the site
// root, like content/media-da/), so the /assets/docs/… link paths resolve in
// preview. They are NOT part of the code tree.
const ASSETS_DOCS = path.join(CONTENT, 'assets/docs');
const MANIFEST = path.join(ROOT, 'tools/assets/docs-manifest.json');
const LIVE_BASE = 'https://pbio.com.br/web/pbio';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const DOC_EXT = /\.(pdf|docx?|xlsx?|pptx?)$/i;

/** Recursively collect non-draft *.plain.html that reference /documents/. */
async function collectDocPages(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full === path.join(CONTENT, 'media-da') || full === ASSETS_DOCS
        || entry.name === 'assets' || entry.name === 'drafts') continue;
      out.push(...await collectDocPages(full));
    } else if (entry.name.endsWith('.plain.html')) {
      const html = await readFile(full, 'utf8');
      if (/\/documents\//.test(html) || /assets\/documents\//.test(html)) out.push(full);
    }
  }
  return out;
}

const pageSlug = (docPath) => path.relative(CONTENT, docPath).replace(/\.plain\.html$/, '');

/** Deaccent + lowercase + hyphenate to match the migration's slugifier and to
 *  produce EDS-friendly file names (ASCII, no spaces/specials). */
function edsSlug(nameNoExt) {
  return nameNoExt
    .normalize('NFKD').replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // any non-alnum → hyphen
    .replace(/^-+|-+$/g, '') // trim hyphens
    .replace(/-{2,}/g, '-'); // collapse repeats
}

const alnum = (s) => s.replace(/[^a-z0-9]/g, '');

/** Normalized Levenshtein similarity (0..1) between two short strings. */
function similarity(a, b) {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const dist = dp[a.length][b.length];
  return 1 - dist / Math.max(a.length, b.length);
}

/** From a migrated href, derive { key, lastSlug }. The migrated last segment is
 *  e.g. "20170420-raint-exercicio-2016-pdf" (ext folded in with a hyphen). */
function keyFromMigratedHref(href) {
  // numeric-folder form
  const m = href.match(/documents\/(\d+)\/(\d+)\/([^/"?]+)/i);
  if (m) {
    const [, a, b, last] = m;
    // strip the trailing extension slug(s) the migration appended: the served
    // "-pdf", plus an inner office ext for double-extension docs (the live
    // "…FUP 1.docx.pdf" migrated to "…-fup-1-docx-pdf"; both exts must go so the
    // key equals the live parse which also drops ".docx.pdf").
    const noExt = last
      .replace(/-(pdf|docx|xlsx|pptx)$/i, '')
      .replace(/-(docx?|xlsx?|pptx?)$/i, '');
    const slug = edsSlug(noExt);
    return {
      a, b, key: `${a}/${b}/${slug}`, alnum: alnum(slug), slug,
    };
  }
  // alias form: …/documents/d/pbio/{slug}[-pdf]  — PBio's own docs (POC-repo,
  // pbio.com.br, or the internal lfr.cloud host). NOT the external
  // transparencia.petrobras.com.br links, which stay external.
  if (!/transparencia\.petrobras/i.test(href)) {
    const am = href.match(/\/documents\/(d)\/(pbio)\/([^/"?]+)/i);
    if (am) {
      const [, a, b, last] = am;
      const noExt = last.replace(/-(pdf|docx|xlsx|pptx)$/i, '');
      const slug = edsSlug(noExt);
      return {
        a, b, key: `${a}/${b}/${slug}`, alnum: alnum(slug), slug,
      };
    }
  }
  return null;
}

/** From a live download URL, derive { a, b, key, alnum, url, ext, realName }.
 *  GREEDY on the name so a double extension like "ACT….docx.pdf" keeps ".docx"
 *  in the name (matching the migrated "-docx" slug) and takes ".pdf" as ext. */
function parseLiveUrl(u) {
  // numeric-folder form: /documents/{a}/{b}/{Real Name}.pdf/{uuid}?…
  const m = u.match(/\/documents\/(\d+)\/(\d+)\/(.+\.(pdf|docx?|xlsx?|pptx?))(?:\/[0-9a-f-]{8,})/i);
  if (m) {
    const [, a, b, filenameEnc, ext] = m;
    const filename = decodeURIComponent(filenameEnc);
    // drop the served extension AND any inner office extension (e.g.
    // "…FUP 1.docx.pdf" → name "…FUP 1"), matching the migrated slugifier which
    // dropped both. Keeps the real served ext for the local filename.
    const nameNoExt = filename.replace(DOC_EXT, '').replace(DOC_EXT, '');
    const slug = edsSlug(nameNoExt);
    return {
      a, b, key: `${a}/${b}/${slug}`, alnum: alnum(slug), url: u, ext: `.${ext.toLowerCase()}`, realName: filename,
    };
  }
  // alias form: /documents/d/pbio/{slug}?download=true  (no numeric folders, no
  // dotted ext in the URL — served as PDF). Key on "d/pbio/{slug}".
  const am = u.match(/\/documents\/(d)\/(pbio)\/([^/?"'\s<>]+)/i);
  if (am) {
    const [, a, b, rawSlug] = am;
    const slug = edsSlug(decodeURIComponent(rawSlug));
    return {
      a, b, key: `${a}/${b}/${slug}`, alnum: alnum(slug), url: u, ext: '.pdf', realName: rawSlug,
    };
  }
  return null;
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** Collect real download URLs from a live page's HTML — both the numeric-folder
 *  form (…/documents/{a}/{b}/Name.ext/{uuid}) and the d/pbio alias form. */
function extractLiveDocUrls(html) {
  const urls = new Set();
  // capture the WHOLE download URL up to the uuid path so double-extension names
  // ("….docx.pdf") aren't truncated at the first extension.
  const reNum = /https:\/\/pbio\.com\.br\/documents\/\d+\/\d+\/[^"'\s<>]+?\.(?:pdf|docx?|xlsx?|pptx?)\/[0-9a-f-]{8,}[^"'\s<>]*/gi;
  // alias links are often RELATIVE (/documents/d/pbio/…); resolve to pbio.com.br.
  const reAlias = /(?:https:\/\/pbio\.com\.br)?\/documents\/d\/pbio\/[^"'\s<>]+/gi;
  let m;
  // eslint-disable-next-line no-cond-assign
  while ((m = reNum.exec(html))) urls.add(m[0].replace(/&amp;/g, '&'));
  // eslint-disable-next-line no-cond-assign
  while ((m = reAlias.exec(html))) {
    const abs = m[0].startsWith('http') ? m[0] : `https://pbio.com.br${m[0]}`;
    urls.add(abs.replace(/&amp;/g, '&'));
  }
  return [...urls];
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://pbio.com.br/' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ctype = res.headers.get('content-type') || '';
  const buf = Buffer.from(await res.arrayBuffer());
  if (!/pdf|officedocument|msword|excel|powerpoint|octet-stream/i.test(ctype) && buf.length < 1000) {
    throw new Error(`not a document (type=${ctype}, ${buf.length}B)`);
  }
  await writeFile(dest, buf);
  return buf.length;
}

async function main() {
  const args = process.argv.slice(2);
  const pages = args.length
    ? args.map((p) => path.join(CONTENT, `${p}.plain.html`))
    : await collectDocPages(CONTENT);

  const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
  let totalDocs = 0; let downloaded = 0; let reused = 0; let unmatched = 0; let failed = 0;

  for (const doc of pages) {
    if (!existsSync(doc)) { console.warn(`skip (missing): ${doc}`); continue; }
    const slug = pageSlug(doc);
    let html = await readFile(doc, 'utf8');

    const migratedHrefs = [...new Set(
      (html.match(/href="[^"]*documents[^"]*"/gi) || [])
        .map((h) => h.replace(/^href="/, '').replace(/"$/, '')),
    )];
    if (!migratedHrefs.length) continue;

    // Fetch the live page to get real download URLs. `index` is the site root,
    // not /web/pbio/index.
    const liveUrl = slug === 'index' ? 'https://pbio.com.br/' : `${LIVE_BASE}/${slug}`;
    const liveMap = new Map();
    try {
      const liveHtml = await fetchText(liveUrl);
      for (const u of extractLiveDocUrls(liveHtml)) {
        const parsed = parseLiveUrl(u);
        if (parsed && !liveMap.has(parsed.key)) liveMap.set(parsed.key, parsed);
      }
    } catch (e) {
      console.warn(`  live page fetch failed for ${slug}: ${e.message}`);
    }

    console.log(`\n${slug}: ${migratedHrefs.length} doc link(s), ${liveMap.size} live match candidates`);
    const dir = path.join(ASSETS_DOCS, slug);

    const liveList = [...liveMap.values()];

    for (const href of migratedHrefs) {
      totalDocs += 1;
      const parsed = keyFromMigratedHref(href);
      if (!parsed) { console.warn(`  ? unparseable href: ${href}`); unmatched += 1; continue; }
      let live = liveMap.get(parsed.key);
      // Fuzzy fallback: within the SAME folder pair, pick the closest live name
      // (absorbs slugifier accent-drop differences, e.g. exerc-cio vs exercicio).
      if (!live) {
        const inFolder = liveList.filter((c) => c.a === parsed.a && c.b === parsed.b);
        let best = null; let bestScore = 0;
        for (const c of inFolder) {
          const s = similarity(parsed.alnum, c.alnum);
          if (s > bestScore) { bestScore = s; best = c; }
        }
        if (best && bestScore >= 0.85) { live = best; console.log(`  ~ fuzzy match (${bestScore.toFixed(2)}): ${parsed.slug} → ${best.realName}`); }
      }
      if (!live) { console.warn(`  ✗ no live match: ${parsed.key}`); unmatched += 1; continue; }

      const filename = `${parsed.slug}${live.ext}`;
      const localPath = `/assets/docs/${slug}/${filename}`;
      const destFile = path.join(dir, filename);
      await mkdir(dir, { recursive: true });

      // download unless already present with a plausible size
      let bytes = null;
      if (existsSync(destFile) && (await stat(destFile)).size > 1000) {
        bytes = (await stat(destFile)).size; reused += 1;
      } else {
        try { bytes = await download(live.url, destFile); downloaded += 1; } catch (e) {
          console.error(`  FAIL download ${parsed.slug}: ${e.message}`); failed += 1; continue;
        }
      }

      // rewrite the href in the doc (idempotent)
      if (html.includes(`"${href}"`)) {
        html = html.split(`"${href}"`).join(`"${localPath}"`);
      }

      manifest[`${slug}::${filename}`] = {
        page: slug,
        localPath,
        originalHref: href,
        sourceUrl: live.url,
        sourceName: live.realName,
        bytes,
      };
      console.log(`  ✓ ${filename} (${(bytes / 1024).toFixed(0)} KB)`);
    }

    await writeFile(doc, html);
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`\nDocs seen ${totalDocs}: downloaded ${downloaded}, reused ${reused}, unmatched ${unmatched}, failed ${failed}.`);
  console.log(`Manifest → ${path.relative(ROOT, MANIFEST)}`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
