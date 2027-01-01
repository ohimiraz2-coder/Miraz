// The same pages as one document for Claude, where only plain #links work.
import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { Page } from '~/components/frame.jsx';
import { ViewerProvider, useViewer } from '~/components/viewer.jsx';
import { person, project } from '~/lib/content.js';
import { Platform } from '~/lib/platform.jsx';
import { CV_PARTS, CvPage } from '~/sections/cv.jsx';
import { HomePage } from '~/sections/home.jsx';
import { ProjectPage } from '~/sections/project.jsx';
import { pages, toggleTheme, useReviews, useSender } from './shared.jsx';

const toHash = to => {
  const [, path, , place] = /^\/([^?#]*)(\?[^#]*)?(?:#(.*))?$/.exec(to);
  return `#${place || path.split('/').at(-1) || 'top'}`;
};
const Link = ({ to, ...rest }) => <a href={toHash(to)} {...rest} />;
/** Which page a #name belongs to, and which place on it. */
const find = id => (project(id) ? { page: id } : id === 'cv' ? { page: 'cv' } : CV_PARTS.includes(id) ? { page: 'cv', place: id } : { page: '', place: id && id !== 'top' ? id : undefined });

/** Saves the PDF where the viewer allows it, and shows the pages everywhere else. */
function useSaver() {
  const [saver, setSaver] = useState(null);
  useEffect(() => { let on = true; window.claude?.use?.('downloads').then(d => on && d && setSaver(() => d), () => {}); return () => { on = false; }; }, []);
  return saver;
}
function CvLink({ className, children }) {
  const open = useViewer(), saver = useSaver();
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

export function App() {
  const [page, setPage] = useState(''), { reviews, addReview } = useReviews(), saver = useSaver();
  const value = useMemo(() => ({
    Link, media: p => p, useSender, toggleTheme, counts: false, instant: false, CvLink, here: '', reviews, addReview,
    saveFile: saver ? file => saver.save({ filename: file.name, data: file }) : undefined,
  }), [reviews, addReview, saver]);
  useEffect(() => {
    let first = true, shown = '';
    const go = () => {
      const next = find(decodeURIComponent(location.hash.slice(1))), changes = next.page !== shown;
      const paint = () => {
        flushSync(() => setPage(next.page));
        document.title = project(next.page) ? `${project(next.page).title} | ${person.name}` : next.page ? `CV | ${person.name}` : person.name;
        if (!next.place) scrollTo({ top: 0, behavior: 'instant' });
        else {
          document.getElementById(next.place)?.scrollIntoView({ behavior: first || changes ? 'instant' : undefined });
          if (first) settle(next.place);
        }
        first = false;
      };
      shown = next.page;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!first && changes && document.startViewTransition && !calm) document.startViewTransition(paint).ready.catch(() => {}); else if (!first || next.page || next.place) paint(); else first = false;
    };
    addEventListener('hashchange', go);
    go();
    return () => removeEventListener('hashchange', go);
  }, []);
  // a click on the link you are already at should still take you there
  const again = e => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.getAttribute('href') !== location.hash) return;
    const { place } = find(location.hash.slice(1));
    if (place) document.getElementById(place)?.scrollIntoView(); else scrollTo({ top: 0 });
  };
  return (
    <Platform.Provider value={value}>
      <ViewerProvider>
        <div onClick={again}><Page at={project(page) ? 'work' : page || 'home'}>{project(page) ? <ProjectPage key={page} slug={page} /> : page === 'cv' ? <CvPage /> : <HomePage />}</Page></div>
      </ViewerProvider>
    </Platform.Provider>
  );
}
