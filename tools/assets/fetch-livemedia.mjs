#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-continue, no-console --
   Node build-time tooling; sequential downloads intentional, console is the UI. */
/**
 * fetch-livemedia.mjs — localize IMAGE assets that reference live pbio.com.br
 * /documents/ URLs (from freshly imported pages) into content/media-da/{page}/,
 * per docs/asset-localization-playbook.md. Rewrites <img src>/<source srcset>.
 * Args: page slugs (relative, no .plain.html). Idempotent.
 */
import {
  readFile, writeFile, mkdir, stat,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT = path.join(ROOT, 'content');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const IMG_RE = /(src|srcset)="(https:\/\/pbio\.com\.br\/documents\/[^"]+?\.(png|jpe?g|svg|webp|gif))([^"]*)"/gi;

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://pbio.com.br/' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ctype = res.headers.get('content-type') || '';
  if (!/image|svg/i.test(ctype) && !buf.subarray(0, 200).toString('utf8').includes('<svg')) {
    throw new Error(`not image (${ctype})`);
  }
  return buf;
}

async function main() {
  const slugs = process.argv.slice(2);
  let fixed = 0; let filesChanged = 0; let failed = 0;
  const cache = new Map();
  for (const slug of slugs) {
    const doc = path.join(CONTENT, `${slug}.plain.html`);
    if (!existsSync(doc)) { console.warn(`skip missing ${slug}`); continue; }
    let html = await readFile(doc, 'utf8');
    const dir = path.join(CONTENT, 'media-da', slug);
    let changed = false;
    const matches = [...html.matchAll(IMG_RE)];
    const seen = new Set();
    for (const m of matches) {
      const url = (m[2] + (m[4] || '')).replace(/&amp;/g, '&');
      const cleanUrl = m[2].replace(/&amp;/g, '&');
      const ext = `.${m[3].toLowerCase().replace('jpeg', 'jpg')}`;
      const key = cleanUrl;
      if (seen.has(key)) continue;
      let buf;
      try { buf = cache.get(key) || await download(url); cache.set(key, buf); } catch (e) { console.error(`  FAIL ${slug}: ${e.message}`); failed += 1; continue; }
      const sha1 = createHash('sha1').update(buf).digest('hex');
      const filename = `media-${sha1}-${sha1.slice(0, 8)}${ext}`;
      await mkdir(dir, { recursive: true });
      const dest = path.join(dir, filename);
      if (!existsSync(dest) || (await stat(dest)).size !== buf.length) await writeFile(dest, buf);
      const localPath = `/media-da/${slug}/${filename}`;
      // rewrite every src/srcset that used this cleanUrl (with or without query)
      const esc = cleanUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(src|srcset)="${esc}[^"]*"`, 'g');
      const before = html;
      html = html.replace(re, `$1="${localPath}"`);
      if (html !== before) { changed = true; fixed += 1; }
      seen.add(key);
      console.log(`  ${slug}: ${path.basename(cleanUrl)} -> ${localPath}`);
    }
    if (changed) { await writeFile(doc, html); filesChanged += 1; }
  }
  console.log(`\nLocalized ${fixed} image refs across ${filesChanged} files. Failed: ${failed}.`);
  if (failed) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exit(1); });
