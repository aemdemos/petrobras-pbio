/**
 * Sticky in-page anchor navigation.
 * Authored as a block containing links whose hrefs are in-page fragments
 * (e.g. #estatuto-social). Renders a horizontal, scrollable bar with left/right
 * scroll controls, smooth-scrolls to the target on click, and marks the
 * clicked link as active (the first link is active by default).
 * @param {Element} block The block element
 */

/** Accent/diacritic-insensitive slug for matching hrefs to heading ids. */
const normalizeId = (s) => (s || '')
  .normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function decorate(block) {
  // Every authored link in the ribbon. The links may be in-page fragments
  // (#estatuto-social) OR — after migration — absolute/relative page URLs whose
  // LABEL matches an in-page section heading (the source's anchor-nav jumps to
  // sections on the same page). We resolve by fragment first, then by label.
  const links = [...block.querySelectorAll('a')];

  // Build an accent-normalized lookup of every element that has an id so a nav
  // href like #principais-operacoes resolves to a heading id like
  // "principais-operações" even though the accents differ.
  const byNormId = new Map();
  // Accent-normalized lookup of headings by their text, so a ribbon label like
  // "Missão, Visão e Valores" resolves to the matching <h2> even when the
  // authored href is an absolute URL rather than a #fragment.
  const byNormText = new Map();
  document.querySelectorAll('main [id]').forEach((el) => {
    const key = normalizeId(el.id);
    if (!byNormId.has(key)) byNormId.set(key, el);
  });
  document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6').forEach((el) => {
    if (!el.id) return;
    const key = normalizeId(el.textContent);
    if (key && !byNormText.has(key)) byNormText.set(key, el);
  });
  const resolveTarget = (rawId, label) => document.getElementById(rawId)
    || byNormId.get(normalizeId(rawId))
    || byNormText.get(normalizeId(label)) || null;

  const nav = document.createElement('nav');
  nav.className = 'anchornav-sticky-menu';
  nav.setAttribute('aria-label', 'In-page navigation');

  // All the rendered tab links, so the click handler can clear the others.
  const tabs = [];

  // The clicked tab becomes the active one; CSS styles `.active`. This is the
  // single source of truth — no scroll-spy — so the selection never jumps back.
  const setActive = (activeLink) => {
    tabs.forEach((link) => link.classList.toggle('active', link === activeLink));
    if (activeLink && nav.scrollWidth > nav.clientWidth) {
      activeLink.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  links.forEach((a) => {
    const href = a.getAttribute('href') || '';
    const label = a.textContent.trim();
    // Only treat the href as an in-page id when it's an actual #fragment;
    // migrated absolute URLs fall through to label-based resolution.
    const rawId = href.startsWith('#') ? href.slice(1) : '';
    const target = resolveTarget(rawId, label);
    const link = document.createElement('a');
    // point at the real element id so native anchor navigation also works;
    // keep the original href as a last resort when nothing resolves in-page.
    let hrefOut = href || '#';
    if (target) hrefOut = `#${target.id}`;
    else if (rawId) hrefOut = `#${rawId}`;
    link.href = hrefOut;
    link.textContent = label;
    link.className = 'anchornav-sticky-item';
    link.addEventListener('click', (e) => {
      setActive(link);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    tabs.push(link);
    nav.append(link);
  });

  const scrollLeft = document.createElement('button');
  scrollLeft.type = 'button';
  scrollLeft.className = 'anchornav-sticky-scroll left';
  scrollLeft.setAttribute('aria-label', 'Scroll navigation left');

  const scrollRight = document.createElement('button');
  scrollRight.type = 'button';
  scrollRight.className = 'anchornav-sticky-scroll right';
  scrollRight.setAttribute('aria-label', 'Scroll navigation right');

  const scrollBy = (dir) => nav.scrollBy({ left: dir * (nav.clientWidth * 0.6), behavior: 'smooth' });
  scrollLeft.addEventListener('click', () => scrollBy(-1));
  scrollRight.addEventListener('click', () => scrollBy(1));

  block.textContent = '';
  block.append(scrollLeft, nav, scrollRight);

  // Default: the first label in the ribbon is selected.
  setActive(tabs[0] || null);
}
