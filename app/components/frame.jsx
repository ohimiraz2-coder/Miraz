import { useEffect, useRef, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { useSection } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { useVisitors } from '~/lib/visitors.js';
import { Decoder, Icon, Mark } from './bits.jsx';

const NAV = [['work', 'Work'], ['awards', 'Awards'], ['about', 'About'], ['reviews', 'Reviews'], ['contact', 'Contact']];
const IDS = NAV.map(n => n[0]);

export function Header({ now }) {
  const { toggleTheme } = usePlatform();
  return (
    <header className="top">
      <div className="wrap top-row">
        <Go to="/" className="brand"><Mark /><Decoder text={person.name} /></Go>
        <nav aria-label="Main">
          {NAV.map(([id, label]) => <Go key={id} to={`/#${id}`} aria-current={now === id ? 'true' : undefined}>{label}</Go>)}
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
function Dock({ now }) {
  return (
    <nav className="dock" aria-label="Sections">
      {NAV.map(([id, label]) => <Go key={id} to={`/#${id}`} aria-current={now === id ? 'true' : undefined}><Icon name={id} size={23} />{label}</Go>)}
    </nav>
  );
}

const nice = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** The number of visitors, and a field with one barley plant for each of them. */
function Visitors() {
  const { number, mine } = useVisitors(), box = useRef(null), [Field, setField] = useState(null), { media } = usePlatform();
  useEffect(() => {
    if (number === null) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./field.jsx').then(m => setField(() => m.Field), () => {});
    }, { rootMargin: '500px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, [number]);
  if (number === null) return null;
  const count = number.toLocaleString('en-GB');
  return (
    <div className="visitors" ref={box}>
      <p>
        <b>{count} {number === 1 ? 'visitor' : 'visitors'}</b> since {nice(content.visitors.since)}. {content.visitors.line}
        {mine && <> <b className="mine">Yours is number {mine.toLocaleString('en-GB')}.</b></>}
      </p>
      <div className="plot">{Field && <Field count={number} mine={mine} src={media('media/plants/field.webp')} />}</div>
    </div>
  );
}

export function Footer() {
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

export function Page({ home = false, children }) {
  const now = useSection(IDS, home);
  return (
    <>
      <a className="skip" href="#main">Skip to the main content</a>
      <Header now={now} />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <Dock now={now} />
    </>
  );
}
