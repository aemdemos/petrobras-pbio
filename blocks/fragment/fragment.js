/*
 * Fragment Block
 * Include content on a page as a fragment.
 * https://www.aem.live/developer/block-collection/fragment
 */

// eslint-disable-next-line import/no-cycle
import {
  decorateMain,
} from '../../scripts/scripts.js';

import {
  loadSections,
} from '../../scripts/aem.js';

/**
 * Loads a fragment.
 * @param {string} path The path to the fragment
 * @returns {HTMLElement} The root element of the fragment
 */
export async function loadFragment(path) {
  let fragmentPath = path;
  // Migrated fragments often carry an ABSOLUTE href to the source/POC repo
  // (e.g. https://main--repo--owner.aem.live/fragments/…). Reduce any absolute
  // URL to its same-origin path so it loads locally. Also drop a leading
  // "/content" prefix left over from the authoring path.
  if (fragmentPath && /^https?:\/\//i.test(fragmentPath)) {
    try {
      fragmentPath = new URL(fragmentPath).pathname;
    } catch {
      fragmentPath = null;
    }
  }
  if (fragmentPath && fragmentPath.startsWith('/content/')) {
    fragmentPath = fragmentPath.slice('/content'.length);
  }
  if (fragmentPath && fragmentPath.startsWith('/') && !fragmentPath.startsWith('//')) {
    const resp = await fetch(`${fragmentPath}.plain.html`);
    if (resp.ok) {
      const main = document.createElement('main');
      main.innerHTML = await resp.text();

      // reset base path for media to fragment base
      const resetAttributeBase = (tag, attr) => {
        main.querySelectorAll(`${tag}[${attr}^="./media_"]`).forEach((elem) => {
          const base = new URL(fragmentPath, window.location);
          elem[attr] = new URL(elem.getAttribute(attr), base).href;
        });
      };
      resetAttributeBase('img', 'src');
      resetAttributeBase('source', 'srcset');

      decorateMain(main);
      await loadSections(main);
      return main;
    }
  }
  return null;
}

export default async function decorate(block) {
  const link = block.querySelector('a');
  const path = link ? link.getAttribute('href') : block.textContent.trim();
  const fragment = await loadFragment(path);
  if (fragment) block.replaceChildren(...fragment.childNodes);
}
