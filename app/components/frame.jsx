import { useEffect, useState } from 'react';
import content, { person } from '~/lib/content.js';
import { useSection } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { useVisitors } from '~/lib/visitors.js';
import { Decoder, Icon, Mark } from './bits.jsx';

const NAV = [['work', 'Work'], ['awards', 'Awards'], ['about', 'About'], ['reviews', 'Reviews'], ['contact', 'Contact']];
const IDS = NAV.map(n => n[0]);

export function Header({ home }) {
  const { toggleTheme } = usePlatform();
  const [open, setOpen] = useState(false);
  const now = useSection(IDS, home);
  useEffect(() => {
    if (!open) return;
    const esc = e => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);
  const shut = () => setOpen(false);
  return (
    <header className="top" data-open={open}>
      <div className="wrap top-row">
        <Go to="/" className="brand" onClick={shut}><Mark /><Decoder text={person.name} /></Go>
        <nav id="menu" aria-label="Main">
          {NAV.map(([id, label]) => <Go key={id} to={`/#${id}`} onClick={shut} aria-current={now === id ? 'true' : undefined}>{label}</Go>)}
          <button type="button" className="menu-theme" onClick={toggleTheme}><span className="to-dark">Use the dark theme</span><span className="to-light">Use the light theme</span></button>
        </nav>
        <button type="button" className="round bare wide-theme" onClick={toggleTheme} >
          <span className="to-dark"><Icon name="moon" /><span className="unseen">Use the dark theme</span></span><span className="to-light"><Icon name="sun" /><span className="unseen">Use the light theme</span></span>
        </button>
        <Go to="/#contact" className="button cta" onClick={shut}>Work with me</Go>
        <button type="button" className="round bare menu-button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(o => !o)} aria-label={open ? 'Close the menu' : 'Open the menu'}>
          <Icon name={open ? 'close' : 'menu'} size={24} />
        </button>
      </div>
    </header>
  );
}

const nice = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function Visitors() {
  const number = useVisitors();
  if (number === null) return null;
  return <p className="visitors"><b>{number.toLocaleString('en-GB')} {number === 1 ? 'visitor' : 'visitors'}</b> since {nice(content.visitors.since)}</p>;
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
        <div className="foot-facts quiet">
          <Visitors />
          <p>Updated {nice(content.updated)}</p>
        </div>
      </div>
    </footer>
  );
}

export function Page({ home = false, children }) {
  return (
    <>
      <a className="skip" href="#main">Skip to the main content</a>
      <Header home={home} />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}

