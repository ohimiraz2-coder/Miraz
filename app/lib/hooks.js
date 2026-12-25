import { useEffect, useState, useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';
export function useCalm() {
  return useSyncExternalStore(
    cb => { const m = matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia(query).matches,
    () => false
  );
}

/** Which section is on screen, for the marker in the menu. */
export function useSection(ids, active = true) {
  const [now, setNow] = useState('');
  const key = ids.join();
  useEffect(() => {
    if (!active) { setNow(''); return; }
    const io = new IntersectionObserver(
      list => list.forEach(e => { if (e.isIntersecting) setNow(e.target.id); else setNow(n => (n === e.target.id ? '' : n)); }),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    key.split(',').forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [key, active]);
  return now;
}

export const whenIdle = fn => {
  if ('requestIdleCallback' in window) { const id = requestIdleCallback(fn, { timeout: 1200 }); return () => cancelIdleCallback(id); }
  const id = setTimeout(fn, 250);
  return () => clearTimeout(id);
};

/** Species names are written between asterisks in the content file. */
export function parts(text) {
  return text.split('*').map((t, i) => ({ t, em: i % 2 === 1 }));
}
