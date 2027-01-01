// Runs in the head of every page of the website, before anything is painted.
(() => {
  const root = document.documentElement;
  try { const theme = localStorage.getItem('theme'); if (theme) root.dataset.theme = theme; } catch { /* then the device decides */ }
  // somebody who follows a link to a place is there at once, without a ride down the page
  if (location.hash) {
    root.style.scrollBehavior = 'auto';
    addEventListener('load', () => setTimeout(() => { root.style.scrollBehavior = ''; }, 400), { once: true });
  }
  // links from the time when everything was one page
  const moved = location.hash && window.__moved?.[location.hash.slice(1)];
  if (moved) location.replace(new URL(moved, document.baseURI));
  // a form is only sent by the script, never by opening the page again with the words in its address
  addEventListener('submit', e => e.preventDefault());
  // the picture of a project glides from its card to its page and back
  const mark = (e, url) => {
    const slug = /\/work\/([\w-]+)/.exec(url || '')?.[1], el = e.viewTransition && slug && document.querySelector(`[data-card="${slug}"] .stage`);
    if (!el) return;
    el.style.viewTransitionName = 'picture';
    e.viewTransition.finished.finally(() => { el.style.viewTransitionName = ''; });
  };
  addEventListener('pageswap', e => mark(e, e.activation?.entry?.url));
  addEventListener('pagereveal', e => mark(e, window.navigation?.activation?.from?.url));
})();
