#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-continue, no-console --
   Node build-time tooling (not shipped browser code): sequential awaits are
   intentional to avoid hammering the source server, for..of + continue read
   clearest for the scan/download loops, and console is the script's UI. */
/**
 * fetch-assets.mjs — Asset localization (step 1: download).
 *
 * Scans every content/**\/*.plain.html for cross-repo / external image hotlinks
 * (src + srcset), downloads each into
 *   content/media-da/{page}/media-{sha1}-{first8}.{ext}
 * and writes tools/assets/manifest.json mapping originalUrl -> { daPath, sha1, page, bytes }.
 *
 * Idempotent: re-running re-uses already-downloaded bytes and never duplicates.
 * See docs/asset-localization-playbook.md for the rules this enforces.
 */
import {
  readFile, writeFile, mkdir, readdir, stat,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT = path.join(ROOT, 'content');
const MEDIA_DA = path.join(CONTENT, 'media-da');
const MANIFEST = path.join(ROOT, 'tools/assets/manifest.json');

// Only these extensions are treated as localizable images.
const IMG_EXT = /\.(jpe?g|png|webp|svg|gif|avif)$/i;
// External hotlink matcher — captures the full URL sitting in src/srcset.
const URL_RE = /(?:src|srcset)="(https?:\/\/[^"]+)"/gi;

/** Recursively collect *.plain.html under content/ (skips media-da). */
async function collectDocs(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full === MEDIA_DA) continue;
      out.push(...await collectDocs(full));
    } else if (entry.name.endsWith('.plain.html')) {
      out.push(full);
    }
  }
  return out;
}

/** Doc slug: content/a/b/c.plain.html -> a/b/c */
function pageSlug(docPath) {
  return path.relative(CONTENT, docPath).replace(/\.plain\.html$/, '');
}

async function download(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Referer: 'https://main--ema-petrobras-pbio--meejain.aem.live/',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ctype = res.headers.get('content-type') || '';
  return { buf, ctype };
}

const isImage = (buf, ctype) => {
  if (/^image\//i.test(ctype)) return true;
  if (buf.length < 16) return false;
  const h = buf.subarray(0, 8);
  if (h[0] === 0x89 && h[1] === 0x50) return true; // PNG
  if (h[0] === 0xff && h[1] === 0xd8) return true; // JPEG
  if (buf.subarray(0, 4).toString() === 'RIFF') return true; // WEBP
  if (h[0] === 0x47 && h[1] === 0x49) return true; // GIF
  if (buf.subarray(0, 200).toString('utf8').includes('<svg')) return true; // SVG
  return false;
};

async function main() {
  const docs = await collectDocs(CONTENT);

  // Gather { url -> Set(pages) }.
  const urlPages = new Map();
  for (const doc of docs) {
    const html = await readFile(doc, 'utf8');
    const slug = pageSlug(doc);
    let m;
    URL_RE.lastIndex = 0;
    // eslint-disable-next-line no-cond-assign
    while ((m = URL_RE.exec(html))) {
      const url = m[1];
      if (!IMG_EXT.test(url.split('?')[0])) continue;
      if (!urlPages.has(url)) urlPages.set(url, new Set());
      urlPages.get(url).add(slug);
    }
  }

  console.log(`Scanned ${docs.length} docs; found ${urlPages.size} unique external image URLs.`);

  const manifest = existsSync(MANIFEST)
    ? JSON.parse(await readFile(MANIFEST, 'utf8'))
    : {};

  // Cache downloaded bytes by URL within this run.
  const bytesCache = new Map();
  let downloaded = 0;
  let reused = 0;
  let failed = 0;

  for (const [url, pages] of urlPages) {
    let dl;
    try {
      if (bytesCache.has(url)) {
        dl = bytesCache.get(url);
        reused += 1;
      } else {
        dl = await download(url);
        if (!isImage(dl.buf, dl.ctype)) throw new Error(`not an image (type=${dl.ctype}, ${dl.buf.length}B)`);
        bytesCache.set(url, dl);
        downloaded += 1;
      }
    } catch (err) {
      console.error(`  FAIL ${url} -> ${err.message}`);
      failed += 1;
      continue;
    }

    const sha1 = createHash('sha1').update(dl.buf).digest('hex');
    const first8 = sha1.slice(0, 8);
    const ext = (url.split('?')[0].match(IMG_EXT)[0]).toLowerCase().replace('jpeg', 'jpg');
    const filename = `media-${sha1}-${first8}${ext}`;

    const daPaths = [];
    for (const page of pages) {
      const dir = path.join(MEDIA_DA, page);
      await mkdir(dir, { recursive: true });
      const filePath = path.join(dir, filename);
      if (!existsSync(filePath) || (await stat(filePath)).size !== dl.buf.length) {
        await writeFile(filePath, dl.buf);
      }
      daPaths.push(`/media-da/${page}/${filename}`);
    }

    manifest[url] = {
      sha1, bytes: dl.buf.length, ext, filename, pages: [...pages], daPaths,
    };
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Downloaded ${downloaded}, reused ${reused}, failed ${failed}. Manifest -> ${path.relative(ROOT, MANIFEST)}`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
