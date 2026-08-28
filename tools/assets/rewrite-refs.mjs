#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-continue, no-console --
   Node build-time tooling (not shipped browser code): sequential file I/O is
   intentional, for..of + continue read clearest for the doc loops, and console
   is the script's UI. */
/**
 * rewrite-refs.mjs — Asset localization (step 2: rewrite doc refs).
 *
 * Reads tools/assets/manifest.json and rewrites every <img src> / <source srcset>
 * hotlink in content/**\/*.plain.html to the local /media-da/{page}/<name> path.
 *
 * Rules (docs/asset-localization-playbook.md):
 *  - Only rewrite src/srcset image URLs; never touch <a href>.
 *  - Use the SAME relative path for both src and srcset.
 *  - The path is page-scoped: a URL used on page X points at /media-da/X/<name>.
 * Idempotent: re-running is a no-op once refs are local.
 */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT = path.join(ROOT, 'content');
const MEDIA_DA = path.join(CONTENT, 'media-da');
const MANIFEST = path.join(ROOT, 'tools/assets/manifest.json');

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

const pageSlug = (docPath) => path.relative(CONTENT, docPath).replace(/\.plain\.html$/, '');

async function main() {
  if (!existsSync(MANIFEST)) {
    console.error('No manifest.json — run fetch-assets.mjs first.');
    process.exit(1);
  }
  const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'));
  const docs = await collectDocs(CONTENT);

  let filesChanged = 0;
  let refsRewritten = 0;

  for (const doc of docs) {
    const slug = pageSlug(doc);
    let html = await readFile(doc, 'utf8');
    let changed = false;

    for (const [url, info] of Object.entries(manifest)) {
      const localPath = `/media-da/${slug}/${info.filename}`;
      // Rewrite only when this URL is referenced in a src/srcset attribute.
      const attrRe = new RegExp(`((?:src|srcset)=")${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(")`, 'g');
      const before = html;
      html = html.replace(attrRe, `$1${localPath}$2`);
      if (html !== before) {
        const count = (before.match(attrRe) || []).length;
        refsRewritten += count;
        changed = true;
      }
    }

    if (changed) {
      await writeFile(doc, html);
      filesChanged += 1;
    }
  }

  console.log(`Rewrote ${refsRewritten} refs across ${filesChanged} files.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
