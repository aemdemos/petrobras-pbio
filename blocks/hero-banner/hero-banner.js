/**
 * hero-banner — full-bleed hero with an auto-generated breadcrumb + page title.
 *
 * The breadcrumb is NOT authored: authors only write the title. We build the
 * "Root › … › Current" trail automatically from the URL path, resolving each
 * segment's human label from the site nav (/nav.plain.html), so it always
 * matches the source labels and updates itself as the URL hierarchy changes.
 * Any breadcrumb paragraph an author left in the content is removed.
 * @param {Element} block
 */

let navLabelPromise;

/** Load { "/path": "Label" } from the nav fragment, once, cached. */
async function loadNavLabels() {
  if (!navLabelPromise) {
    navLabelPromise = (async () => {
      const map = new Map();
      try {
        // local dev serves the nav under /content; production at /nav
        let resp = await fetch('/content/nav.plain.html');
        if (!resp.ok) resp = await fetch('/nav.plain.html');
        if (!resp.ok) return map;
        const html = await resp.text();
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        tmp.querySelectorAll('a[href]').forEach((a) => {
          let href = a.getAttribute('href') || '';
          // normalise absolute POC/live hrefs to a path
          try { if (/^https?:\/\//i.test(href)) href = new URL(href).pathname; } catch { /* keep */ }
          href = href.replace(/\/$/, '') || '/';
          const label = a.textContent.trim();
          if (label && !map.has(href)) map.set(href, label);
        });
      } catch { /* no nav — fall back to slug labels */ }
      return map;
    })();
  }
  return navLabelPromise;
}

/** Title-case a URL slug as a last-resort label (accents/words restored loosely). */
function slugToLabel(slug) {
  return decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Build the ordered breadcrumb crumbs for the current path. */
function buildCrumbs(pathname, labels) {
  // strip a leading /content (local dev) and trailing slash
  const clean = pathname.replace(/^\/content(?=\/)/, '').replace(/\.plain\.html$/, '').replace(/\/$/, '') || '/';
  const crumbs = [{ href: '/', label: labels.get('/') || 'Petrobras Biocombustível' }];
  if (clean === '/') return crumbs;
  const segs = clean.split('/').filter(Boolean);
  let acc = '';
  segs.forEach((seg, i) => {
    acc += `/${seg}`;
    const isLast = i === segs.length - 1;
    crumbs.push({
      href: isLast ? null : acc,
      label: labels.get(acc) || slugToLabel(seg),
    });
  });
  return crumbs;
}

/** Render crumbs into a <p class="hero-banner-breadcrumb"> (source markup: text
 *  links separated by " › ", last crumb plain text). */
function renderBreadcrumb(crumbs) {
  const p = document.createElement('p');
  p.className = 'hero-banner-breadcrumb';
  crumbs.forEach((c, i) => {
    if (i > 0) p.append(document.createTextNode(' › '));
    if (c.href) {
      const a = document.createElement('a');
      a.href = c.href;
      a.textContent = c.label;
      p.append(a);
    } else {
      p.append(document.createTextNode(c.label));
    }
  });
  return p;
}

export default async function decorate(block) {
  if (!block.querySelector(':scope > div:first-child picture')) {
    block.classList.add('no-image');
  }

  const contentCell = block.querySelector(':scope > div:last-child > div');
  if (!contentCell) return;
  const heading = contentCell.querySelector('h1, h2, h3');

  // Remove any authored breadcrumb paragraph (the "Root › Current" line an
  // importer/author may have placed before the title) — we own it now. It's a
  // paragraph that precedes the heading and contains a breadcrumb separator.
  const paras = [...contentCell.querySelectorAll(':scope > p')];
  const headingIndex = heading ? [...contentCell.children].indexOf(heading) : -1;
  paras.forEach((para) => {
    const beforeHeading = headingIndex === -1
      || [...contentCell.children].indexOf(para) < headingIndex;
    if (beforeHeading && /›|»/.test(para.textContent)) para.remove();
  });

  // Build + insert the auto breadcrumb above the title.
  const labels = await loadNavLabels();
  const crumbs = buildCrumbs(window.location.pathname, labels);
  const bc = renderBreadcrumb(crumbs);
  if (heading) heading.before(bc);
  else contentCell.prepend(bc);
}
