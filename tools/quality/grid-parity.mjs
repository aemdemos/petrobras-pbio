#!/usr/bin/env node
/* eslint-disable no-await-in-loop, no-restricted-syntax, no-console */
/**
 * grid-parity.mjs — measure content-box geometry on the SOURCE (pbio.com.br) vs
 * the LOCAL migrated page, at each breakpoint, to check grid/CSS parity.
 *
 * For each representative page it measures, per viewport:
 *   - the dominant CONTENT WRAPPER left/right/width (the grid container edges)
 *   - the hero/breadcrumb band
 *   - the first heading + first body paragraph left edges (content indent)
 * and prints a source-vs-local diff. Not a pass/fail gate — a measurement report
 * to drive the grid build.
 *
 * Usage: node tools/quality/grid-parity.mjs
 */
// eslint-disable-next-line import/no-extraneous-dependencies -- dev-only measurement tool
import { chromium } from '@playwright/test';

const VIEWPORTS = [390, 768, 992, 1280];
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// representative page per template → [localPath, livePath]
const PAGES = [
  ['/', 'https://pbio.com.br/'],
  ['/institucional', 'https://pbio.com.br/web/pbio/institucional'],
  ['/acesso-a-informacao', 'https://pbio.com.br/web/pbio/acesso-a-informacao'],
  ['/acesso-a-informacao/acoes-e-programas', 'https://pbio.com.br/web/pbio/acesso-a-informacao/acoes-e-programas'],
  ['/acesso-a-informacao/receitas-e-despesas', 'https://pbio.com.br/web/pbio/acesso-a-informacao/receitas-e-despesas'],
  ['/acesso-a-informacao/convenios-e-transferencias', 'https://pbio.com.br/web/pbio/acesso-a-informacao/convenios-e-transferencias'],
  ['/institucional/orgaos-estatutarios', 'https://pbio.com.br/web/pbio/institucional/orgaos-estatutarios'],
  ['/cartas-de-governanca-e-politicas-publicas', 'https://pbio.com.br/web/pbio/cartas-de-governanca-e-politicas-publicas'],
];

// runs in page: find the dominant content wrapper (the block that most body
// paragraphs share as their bounding column) and report its edges + a few marks.
function probe() {
  const round = (n) => Math.round(n);
  const vw = window.innerWidth;
  // candidate: the widest common left/right among long paragraphs in main
  const mainEl = document.querySelector('main') || document.body;
  const EXCLUDE = 'nav, header, footer, aside, dialog, [role="dialog"], [class*="cookie" i], [class*="menu" i], [class*="nav" i], [class*="sidebar" i]';
  const visible = (e) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    if (e.closest(EXCLUDE)) return false;
    const r = e.getBoundingClientRect();
    // must be on-screen horizontally and a real width
    const onScreen = r.width > 40 && r.left >= 0 && r.right <= window.innerWidth + 1;
    return onScreen && e.textContent.trim().length > 60;
  };
  const paras = [...mainEl.querySelectorAll('p, li')].filter(visible);
  // dominant left edge (mode)
  const leftCounts = {};
  const rightCounts = {};
  for (const p of paras) {
    const r = p.getBoundingClientRect();
    const l = round(r.left); const rt = round(r.right);
    leftCounts[l] = (leftCounts[l] || 0) + 1;
    rightCounts[rt] = (rightCounts[rt] || 0) + 1;
  }
  const mode = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0];
  const lMode = mode(leftCounts);
  const rMode = mode(rightCounts);
  const contentLeft = lMode ? Number(lMode[0]) : null;
  const contentRight = rMode ? Number(rMode[0]) : null;
  // first heading left
  const h = mainEl.querySelector('h1, h2');
  const hr = h ? h.getBoundingClientRect() : null;
  return {
    vw,
    contentLeft,
    contentRight,
    contentWidth: contentLeft != null && contentRight != null ? contentRight - contentLeft : null,
    gutterLeft: contentLeft,
    gutterRight: contentLeft != null && contentRight != null ? vw - contentRight : null,
    headingLeft: hr ? round(hr.left) : null,
    paraCount: paras.length,
  };
}

async function measure(browser, url, vw) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: 1000 }, userAgent: UA });
  const page = await ctx.newPage();
  let res = null;
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(500);
    res = await page.evaluate(probe);
  } catch (e) {
    res = { error: e.message.split('\n')[0].slice(0, 50) };
  }
  await ctx.close();
  return res;
}

async function main() {
  const base = process.env.LOCAL_BASE || 'http://localhost:3000';
  const browser = await chromium.launch();
  for (const [localPath, livePath] of PAGES) {
    console.log(`\n=== ${localPath} ===`);
    for (const vw of VIEWPORTS) {
      const src = await measure(browser, livePath, vw);
      const loc = await measure(browser, base + localPath, vw);
      const fmt = (o) => (o.error ? `ERR ${o.error}` : `L=${o.contentLeft} R=${o.contentRight} W=${o.contentWidth} gutter=${o.gutterLeft}/${o.gutterRight} hL=${o.headingLeft}`);
      const dLeft = (!src.error && !loc.error && src.contentLeft != null && loc.contentLeft != null) ? loc.contentLeft - src.contentLeft : '?';
      const dWidth = (!src.error && !loc.error && src.contentWidth != null && loc.contentWidth != null) ? loc.contentWidth - src.contentWidth : '?';
      console.log(`  @${vw}`);
      console.log(`     src: ${fmt(src)}`);
      console.log(`     loc: ${fmt(loc)}`);
      console.log(`     Δleft=${dLeft}  Δwidth=${dWidth}`);
    }
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
