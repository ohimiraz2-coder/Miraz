// What the public website and the Claude page have in common: the forms, the reviews and the theme.
import { useCallback, useEffect, useMemo, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { read } from '~/lib/forms.js';
import { whenIdle } from '~/lib/hooks.js';
import { usePlatform } from '~/lib/platform.jsx';
import { load, send } from './store.js';

// __SITE__ is true for the public website. There the forms save through a small Google script,
// and every review shows by itself. On the Claude page, or when the script does not answer, the
// finished text goes to the visitor's own email app instead.
export const saves = __SITE__ && Boolean(content.store);

function compose(kind, d) {
  if (kind === 'review') return {
    subject: `A review for your website from ${d.name}`,
    text: [`Name: ${d.name}`, `How we know each other: ${d.relation}`, d.work && `Role and organization: ${d.work}`, `Email: ${d.email}`, '', d.review, '', 'You may show my name and this review on your website.'].filter(x => x !== undefined && x !== false).join('\n'),
  };
  return { subject: `${d.type}: message from ${d.name}`, text: `${d.message}\n\n${d.name}\n${d.email}` };
}

export function useSender(kind) {
  const { addReview } = usePlatform();
  const [result, setResult] = useState(null), [busy, setBusy] = useState(false);
  const onSubmit = useCallback(async e => {
    e.preventDefault();
    const d = read(new FormData(e.currentTarget));
    if (d.website) return; // only robots fill the hidden field
    const byEmail = { ok: true, byEmail: true, ...compose(kind, d) };
    if (!saves) return setResult(byEmail);
    setBusy(true);
    try {
      const answer = await send(d);
      if (answer.review) addReview(answer.review);
      setResult(answer);
    } catch { setResult(byEmail); }
    setBusy(false);
  }, [kind, addReview]);
  return { Form: 'form', busy, result, onSubmit, reset: () => setResult(null) };
}

/** Starts with the reviews known when the page was built, then asks for the current list. */
export function useReviews(asks = true) {
  const [list, setList] = useState(null), [mine, setMine] = useState([]);
  useEffect(() => (saves && asks ? whenIdle(() => load().then(setList, () => {})) : undefined), []);
  const addReview = useCallback(r => setMine(m => [...m.filter(x => x.id !== r.id), r]), []);
  const reviews = useMemo(() => {
    const known = list ?? content.reviews.items;
    return [...known, ...mine.filter(r => !known.some(x => x.id === r.id))]; // a new one joins at the end
  }, [list, mine]);
  return { reviews, addReview };
}

export const toggleTheme = () => {
  const root = document.documentElement;
  const now = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = now === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* only until the page is closed */ }
};

export const pages = [1, 2, 3].map(n => ({ src: `media/cv/page-${n}.webp`, title: `CV of ${person.name}`, line: `Page ${n} of 3` }));
