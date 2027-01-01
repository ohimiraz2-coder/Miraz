import { useEffect, useRef, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { useSection } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { useVisitors } from '~/lib/visitors.js';
import { Decoder, Icon, Mark } from './bits.jsx';

const NAV = [['/#work', 'Work', 'work'], ['/cv', 'CV', 'paper'], ['/#about', 'About', 'about'], ['/#reviews', 'Reviews', 'reviews'], ['/#contact', 'Contact', 'contact']];
const IDS = NAV.filter(([to]) => to.startsWith('/#')).map(([to]) => to.slice(2));
const mark = (to, at, now) => (to === `/${at}` ? 'page' : to === `/#${now}` ? 'true' : undefined);

function Header({ at, now }) {
  const { toggleTheme } = usePlatform();
  return (
    <header className="top">
      <div className="wrap top-row">
        <Go to="/" className="brand"><Mark /><Decoder text={person.name} /></Go>
        <nav aria-label="Main">
          {NAV.map(([to, label]) => <Go key={to} to={to} aria-current={mark(to, at, now)}>{label}</Go>)}
        </nav>
        <button type="button" className="round bare" onClick={toggleTheme}>
          <span className="to-dark"><Icon name="moon" /><span className="unseen">Use the dark theme</span></span><span className="to-light"><Icon name="sun" /><span className="unseen">Use the light theme</span></span>
        </button>
        <Go to="/#contact" className="button cta">Work with me</Go>
      </div>
    </header>
  );
}

/** On phones the menu is always in reach of the thumb. */
function Dock({ at, now }) {
  return (
    <nav className="dock" aria-label="Sections">
      {NAV.map(([to, label, icon]) => <Go key={to} to={to} aria-current={mark(to, at, now)}><Icon name={icon} size={23} />{label}</Go>)}
    </nav>
  );
}

const nice = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The barley line that this visitor bred in the game, if there is one. */
function useOwnLine() {
  const [own, setOwn] = useState(null);
  useEffect(() => {
    const look = () => { try { setOwn(JSON.parse(localStorage.getItem('my-barley'))); } catch { /* none */ } };
    look();
    addEventListener('my-barley', look);
    return () => removeEventListener('my-barley', look);
  }, []);
  return own;
}

/** The number of visitors, and a field with one barley plant for each of them. */
function Visitors() {
  const { number, mine } = useVisitors(), own = useOwnLine(), box = useRef(null), [Field, setField] = useState(null), { media } = usePlatform();
  useEffect(() => {
    if (number === null) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./field.jsx').then(m => setField(() => m.Field), () => {});
    }, { rootMargin: '500px' });
    io.observe(box.current);
    // whoever came for the field still sees it when it has grown
    if (location.hash === '#visitors') box.current.parentElement.scrollIntoView({ block: 'end' });
    return () => io.disconnect();
  }, [number]);
  if (number === null) return null;
  const count = number.toLocaleString('en-GB'), name = typeof own?.name === 'string' ? own.name.slice(0, 18) : '';
  return (
    <div className="visitors" ref={box}>
      <p>
        <b>{count} {number === 1 ? 'visitor' : 'visitors'}</b> since {nice(content.visitors.since)}. {content.visitors.line}
        {mine && <> <b className="mine">{name ? `Your “${name}”` : 'Yours'} is number {mine.toLocaleString('en-GB')}.</b></>}
      </p>
      <div className="plot">{Field && <Field count={number} mine={mine} look={own?.look} name={name} src={media('media/plants/visitors.webp')} />}</div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="foot" id="visitors">
      <div className="wrap foot-row">
        <p><b>{person.name}</b><span>{person.place}</span></p>
        <ul>
          {person.links.map(l => <li key={l.url}><a href={l.url} target="_blank" rel="noopener">{l.label}</a></li>)}
          <li><a href={`mailto:${person.email}`}>{person.email}</a></li>
        </ul>
        <p className="quiet">Updated {nice(content.updated)}</p>
      </div>
      <Visitors />
    </footer>
  );
}

/** `at` is the page: home, cv, or work for a project. */
export function Page({ at = 'home', children }) {
  const now = useSection(IDS, at === 'home'), main = useRef(null);
  const skip = e => { e.preventDefault(); main.current.focus({ preventScroll: true }); main.current.scrollIntoView(); };
  return (
    <>
      <a className="skip" href="#main" onClick={skip}>Skip to the main content</a>
      <Header at={at} now={now} />
      <main id="main" tabIndex={-1} ref={main}>{children}</main>
      <Footer />
      <Dock at={at} now={now} />
    </>
  );
}
