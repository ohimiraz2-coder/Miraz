// The same pages without a server: one document and plain #links.
// On the public website the forms save through a small Google script, and every
// review shows by itself. On the Claude page, or when the script does not answer,
// the finished text goes to the visitor's own email app instead.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { Page } from '~/components/frame.jsx';
import { ViewerProvider, useViewer } from '~/components/viewer.jsx';
import content, { person, project } from '~/lib/content.js';
import { read } from '~/lib/forms.js';
import { whenIdle } from '~/lib/hooks.js';
import { Platform, usePlatform } from '~/lib/platform.jsx';
import { HomePage } from '~/sections/home.jsx';
import { CaseStudy } from '~/sections/work.jsx';
import { load, send } from './store.js';

// __SITE__ is true for the public website
const saves = __SITE__ && Boolean(content.store);

const toHash = to => (to === '/' ? '#top' : to.startsWith('/work/') ? `#${to.slice(6)}` : to.replace(/^\//, ''));
const Link = ({ to, ...rest }) => <a href={toHash(to)} {...rest} />;

function compose(kind, d) {
  if (kind === 'review') return {
    subject: `A review for your website from ${d.name}`,
    text: [`Name: ${d.name}`, `How we know each other: ${d.relation}`, d.work && `Role and organization: ${d.work}`, `Email: ${d.email}`, '', d.review, '', 'You may show my name and this review on your website.'].filter(x => x !== '' || true).filter(x => x !== undefined && x !== false).join('\n'),
  };
  return { subject: `${d.type}: message from ${d.name}`, text: `${d.message}\n\n${d.name}\n${d.email}` };
}

function useSender(kind) {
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

const pages = [1, 2, 3].map(n => ({ src: `media/cv/page-${n}.webp`, title: `CV of ${person.name}`, line: `Page ${n} of 3` }));

/** Saves the PDF where the viewer allows it, and shows the pages everywhere else. */
function CvLink({ className, children }) {
  const open = useViewer(), [saver, setSaver] = useState(null);
  useEffect(() => { let on = true; window.claude?.use?.('downloads').then(d => on && d && setSaver(() => d), () => {}); return () => { on = false; }; }, []);
  const click = async () => {
    if (!saver) return open(pages);
    try {
      const file = await fetch(person.cv);
      if (!file.ok) throw new Error('missing');
      await saver.save({ filename: person.cvName, data: await file.blob() });
    } catch (e) { if (e?.code !== 'declined') open(pages); }
  };
  return <button type="button" className={className} onClick={click}>{typeof children !== 'string' ? children : saver ? children : 'View CV'}</button>;
}

/** Fonts and pictures can still move a page that was opened with a direct link. Goes back to the place once, unless the visitor has started to move. */
function settle(id) {
  let hands = false;
  const stop = () => { hands = true; }, kinds = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  kinds.forEach(k => addEventListener(k, stop, { once: true, passive: true }));
  const loaded = new Promise(done => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
  Promise.all([document.fonts.ready, loaded]).then(() => setTimeout(() => {
    kinds.forEach(k => removeEventListener(k, stop));
    if (!hands) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, 80));
}

const toggleTheme = () => {
  const root = document.documentElement;
  const now = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = now === 'dark' ? 'light' : 'dark';
};

/** Starts with the reviews known when the page was built, then asks for the current list. */
function useReviews() {
  const [list, setList] = useState(null), [mine, setMine] = useState([]);
  useEffect(() => (saves ? whenIdle(() => load().then(setList, () => {})) : undefined), []);
  const addReview = useCallback(r => setMine(m => [...m.filter(x => x.id !== r.id), r]), []);
  const reviews = useMemo(() => {
    const known = list ?? content.reviews.items;
    return [...known, ...mine.filter(r => !known.some(x => x.id === r.id))]; // a new one joins at the end
  }, [list, mine]);
  return { reviews, addReview };
}

const fixed = { Link, media: p => p, useSender, toggleTheme, counts: __SITE__, instant: saves, CvLink: __SITE__ ? undefined : CvLink };

export function App() {
  const [slug, setSlug] = useState(null), { reviews, addReview } = useReviews();
  const value = useMemo(() => ({ ...fixed, reviews, addReview }), [reviews, addReview]);
  useEffect(() => {
    let first = true;
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)), next = project(id) ? id : null;
      const paint = () => {
        flushSync(() => setSlug(next));
        document.title = next ? `${project(next).title} | ${person.name}` : person.name;
        if (next || !id || id === 'top') scrollTo({ top: 0, behavior: 'instant' });
        else {
          document.getElementById(id)?.scrollIntoView({ behavior: first ? 'instant' : undefined });
          if (first) settle(id);
        }
        first = false;
      };
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const changes = Boolean(document.querySelector('article.case')) !== Boolean(next) || next;
      if (!first && changes && document.startViewTransition && !calm) document.startViewTransition(paint).ready.catch(() => {}); else if (!first || id) paint(); else first = false;
    };
    addEventListener('hashchange', go);
    go();
    return () => removeEventListener('hashchange', go);
  }, []);
  // a click on the link you are already at should still take you there
  const again = e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.getAttribute('href') !== location.hash) return;
    const id = location.hash.slice(1);
    if (project(id) || id === 'top') scrollTo({ top: 0 }); else document.getElementById(id)?.scrollIntoView();
  };
  return (
    <Platform.Provider value={value}>
      <ViewerProvider>
        <div onClick={again}><Page home={!slug}>{slug ? <CaseStudy slug={slug} /> : <HomePage />}</Page></div>
      </ViewerProvider>
    </Platform.Provider>
  );
}
