#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-continue, no-console --
   Node build-time tooling (not shipped browser code): sequential downloads are
   intentional, for..of + continue read clearest for the loops, console is the UI. */
/**
 * recover-broken.mjs — recover `about:error` image refs by re-sourcing from the LIVE site.
 *
 * The migration left some <picture> refs as the literal string `about:error` (the POC
 * repo had no URL to carry). Those images DO exist on the live source (pbio.com.br), so we
 * download them from there and localize per docs/asset-localization-playbook.md:
 *   - store at content/media-da/{page}/media-{sha1}-{first8}.{ext}
 *   - point BOTH <source srcset> and <img src> at /media-da/{page}/<name>
 *   - only touch <img>/<source> image URLs; never <a href>
 *
 * Because `about:error` carries no URL, refs are matched to their live source image by the
 * <img alt> text (per page). Idempotent: re-running skips already-localized refs.
 */
import {
  readFile, writeFile, mkdir, stat,
} from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CONTENT = path.join(ROOT, 'content');
const MANIFEST = path.join(ROOT, 'tools/assets/manifest.json');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// The "Tanques da Usina" hero, reused on several pages.
const HERO = 'https://pbio.com.br/documents/29533774/29519207/20241119_PBio_Header_Foto-Andre-Valentim_Tanques+da+usina+de+biodiesel+de+Candeias.png/3f86128b-90f4-dc24-14a2-3c5a36a15f22?version=1.0&t=1732022053000';

// Per-page alt-text -> live source URL. Alt text is the join key (about:error has no URL).
const RECOVERY = {
  index: { 'Tanques da Usina de Biodiesel de Candeias (BA). Foto: André Valentim': HERO },
  'acesso-a-informacao/receitas-e-despesas': { 'Tanques da Usina de Biodiesel de Candeias (BA). Foto: André Valentim': HERO },
  'acesso-a-informacao/sancoes-administrativas': { 'Tanques da Usina de Biodiesel de Candeias (BA). Foto: André Valentim': HERO },
  'acesso-a-informacao/servico-de-informacao-ao-cidadao-sic': { 'Tanques da Usina de Biodiesel de Candeias (BA). Foto: André Valentim': HERO },
  'drafts/cards-feature-grid': {
    Receitas: 'https://pbio.com.br/documents/29533774/29519267/receitas.svg/af18d732-5fe4-aaa2-6f53-2cd3f652c233?version=3.0&t=1729283504000',
    'Orçamento de Investimento': 'https://pbio.com.br/documents/29533774/29519267/investimento.svg/0c3c787b-4727-e087-9c83-6fccf435b6b5?version=2.0&t=1729283529000',
    'Diárias e Passagens': 'https://pbio.com.br/documents/29533774/29519267/diarias.svg/b5368d80-358c-9ab4-0bda-3abbd15140a0?version=2.0&t=1729283543000',
    Publicidade: 'https://pbio.com.br/documents/29533774/29519267/publicidade+%281%29.svg/612faa2a-0108-91ce-2eff-9a8d2531db5d?version=3.0&t=1729283517000',
    'Aquisição de Bens': 'https://pbio.com.br/documents/29533774/29519267/aquisicao.svg/ed1cf744-0d9e-d76f-304b-09bddd5049fc?version=3.0&t=1729283563000',
  },
};

const IMG_EXT = /\.(jpe?g|png|webp|svg|gif|avif)$/i;

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://pbio.com.br/' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ctype = res.headers.get('content-type') || '';
  if (!/^image\//i.test(ctype) && !buf.subarray(0, 200).toString('utf8').includes('<svg')) {
    throw new Error(`not an image (type=${ctype}, ${buf.length}B)`);
  }
  return { buf, ctype };
}

function extFor(url, ctype) {
  const m = url.split('?')[0].match(IMG_EXT);
  if (m) return m[0].toLowerCase().replace('jpeg', 'jpg');
  if (/svg/.test(ctype)) return '.svg';
  if (/png/.test(ctype)) return '.png';
  if (/jpe?g/.test(ctype)) return '.jpg';
  return '.png';
}

/** Escape a string for a RegExp literal. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function main() {
  const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
  let filesChanged = 0;
  let refsFixed = 0;
  let failed = 0;

  for (const [page, altMap] of Object.entries(RECOVERY)) {
    const doc = path.join(CONTENT, `${page}.plain.html`);
    if (!existsSync(doc)) { console.warn(`  skip ${page}: no ${page}.plain.html`); continue; }
    let html = await readFile(doc, 'utf8');
    let changed = false;

    for (const [alt, url] of Object.entries(altMap)) {
      // Locate the <picture> whose <img alt="…"> matches, so we rewrite only its
      // two <source srcset="about:error"> + one <img src="about:error">.
      const picRe = new RegExp(`<picture>((?:(?!</picture>).)*?alt="${esc(alt)}"(?:(?!</picture>).)*?)</picture>`, 's');
      const pm = html.match(picRe);
      if (!pm) { console.warn(`  ${page}: no <picture> for alt="${alt}" (already fixed?)`); continue; }
      if (!pm[0].includes('about:error')) { continue; } // idempotent: already localized

      let dl;
      try { dl = await download(url); } catch (e) { console.error(`  FAIL ${page} "${alt}" -> ${e.message}`); failed += 1; continue; }
      const sha1 = createHash('sha1').update(dl.buf).digest('hex');
      const ext = extFor(url, dl.ctype);
      const filename = `media-${sha1}-${sha1.slice(0, 8)}${ext}`;
      const dir = path.join(CONTENT, 'media-da', page);
      await mkdir(dir, { recursive: true });
      const filePath = path.join(dir, filename);
      if (!existsSync(filePath) || (await stat(filePath)).size !== dl.buf.length) {
        await writeFile(filePath, dl.buf);
      }
      const localPath = `/media-da/${page}/${filename}`;

      // Rewrite only the about:error refs inside THIS picture element.
      const fixedPic = pm[0].replace(/(srcset|src)="about:error"/g, `$1="${localPath}"`);
      html = html.replace(pm[0], fixedPic);
      const n = (pm[0].match(/about:error/g) || []).length;
      refsFixed += n;
      changed = true;
      manifest[`${page}::${alt}`] = {
        originalUrl: url, daPath: localPath, sha1, bytes: dl.buf.length, page,
      };
      console.log(`  ${page}: "${alt}" -> ${localPath} (${n} refs, ${dl.buf.length}B)`);
    }

    if (changed) { await writeFile(doc, html); filesChanged += 1; }
  }

  await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`\nFixed ${refsFixed} refs across ${filesChanged} files. Failed: ${failed}.`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
