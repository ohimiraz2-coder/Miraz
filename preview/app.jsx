// The same pages without a server: one document, plain #links, and forms
// that hand the finished text to the visitor's own email app.
import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Page } from '~/components/frame.jsx';
import { ViewerProvider, useViewer } from '~/components/viewer.jsx';
import { person, project } from '~/lib/content.js';
import { read } from '~/lib/forms.js';
import { Platform } from '~/lib/platform.jsx';
import { HomePage } from '~/sections/home.jsx';
import { CaseStudy } from '~/sections/work.jsx';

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
  const [result, setResult] = useState(null);
  const onSubmit = useCallback(e => {
    e.preventDefault();
    const d = read(new FormData(e.currentTarget));
    if (!d.website) setResult({ ok: true, byEmail: true, ...compose(kind, d) });
  }, [kind]);
  return { Form: 'form', busy: false, result, onSubmit, reset: () => setResult(null) };
}

const pages = [1, 2, 3].map(n => ({ src: `media/cv/page-${n}.webp`, title: `CV of ${person.name}`, line: `Page ${n} of 3` }));

/** Saves the PDF where the viewer allows it, and shows the pages everywhere else. */
function CvLink({ className }) {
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
  return <button type="button" className={className} onClick={click}>{saver ? 'Download CV' : 'View CV'}</button>;
}

const toggleTheme = () => {
  const root = document.documentElement;
  const now = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = now === 'dark' ? 'light' : 'dark';
};

// __SITE__ is true for the public website, where a plain download link works
const value = { Link, media: p => p, useSender, toggleTheme, reviews: [], counts: __SITE__, CvLink: __SITE__ ? undefined : CvLink };

export function App() {
  const [slug, setSlug] = useState(null);
  useEffect(() => {
    let first = true;
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)), next = project(id) ? id : null;
      const paint = () => {
        flushSync(() => setSlug(next));
        document.title = next ? `${project(next).title} | ${person.name}` : person.name;
        if (next || !id || id === 'top') scrollTo({ top: 0, behavior: 'instant' });
        else document.getElementById(id)?.scrollIntoView({ behavior: first ? 'instant' : undefined });
        first = false;
      };
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const changes = Boolean(document.querySelector('article.case')) !== Boolean(next) || next;
      if (!first && changes && document.startViewTransition && !calm) document.startViewTransition(paint); else if (!first || id) paint(); else first = false;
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
