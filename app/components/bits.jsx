import { useEffect, useRef, useState } from 'react';
import { parts, useCalm } from '~/lib/hooks.js';
import { usePlatform } from '~/lib/platform.jsx';

/** Three grains and their awns: the mark in the header and the tab icon. */
export function Mark(props) {
  return (
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" {...props}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M16 10V1.8M9.2 13.4 5.4 4.6M22.8 13.4l3.8-8.8M16 25v5.4" />
      </g>
      <g fill="currentColor">
        <path d="M16 8.6c3 3.4 3.4 8.300 0 13.400-3.400-5.100-3-10 0-13.400Z" />
        <path d="M8.600 12.200c4 1.800 6.200 6 5.700 11.600-4.700-2.400-7-6.600-5.700-11.600Z" />
        <path d="M23.400 12.200c-4 1.800-6.200 6-5.700 11.600 4.700-2.400 7-6.600 5.700-11.600Z" />
      </g>
    </svg>
  );
}

const paths = {
  menu: 'M3 7h18M3 12h18M3 17h18',
  close: 'M5 5l14 14M19 5 5 19',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 5l11 7-11 7z',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  check: 'M4 12.500l5 5L20 6.500',
  sun: 'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM12 1.800v2.400M12 19.800v2.400M1.800 12h2.400M19.800 12h2.400M4.800 4.800l1.700 1.700M17.500 17.500l1.700 1.700M4.800 19.200l1.700-1.700M17.500 6.500l1.700-1.700',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z',
  work: 'M12 21v-9M12 12.500c0-4.200 3-7.500 8.500-7.500 0 5-3.200 7.500-8.500 7.500ZM12 15.500c0-3.200-2.600-5.800-7.500-5.800 0 4 2.800 5.800 7.500 5.800Z',
  awards: 'M7.500 4h9v5.500a4.500 4.500 0 0 1-9 0zM7.500 5.500H4.300c0 3 1.300 4.600 3.500 5M16.500 5.500h3.200c0 3-1.300 4.600-3.500 5M12 14v3.500M8.500 20.500h7M9.800 20.500c0-1.800.8-3 2.200-3s2.200 1.200 2.200 3',
  about: 'M12 11.800a3.900 3.900 0 1 0 0-7.800 3.900 3.900 0 0 0 0 7.800ZM4.500 20.300c.7-3.700 3.600-5.700 7.500-5.700s6.800 2 7.500 5.700',
  reviews: 'M4 5h16v11.500h-9L6.500 20.300v-3.800H4zM8 9.300h8M8 12.500h5',
  contact: 'M3.500 6h17v12.500h-17zM4 6.700l8 6.300 8-6.300',
  people: 'M9 11.300a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.700c.6-3.500 3.100-5.400 6.500-5.400s5.900 1.900 6.500 5.400M16 4.600a3.400 3.400 0 0 1 0 6.400M18.300 14.900c1.800.8 2.900 2.500 3.200 4.800',
  badge: 'M3.500 5h17v14.500h-17zM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5.900 16.400c.4-1.700 1.500-2.600 3.100-2.600s2.700.9 3.100 2.600M15 9.500h2.800M15 13h2.800',
  paper: 'M6.500 3.500h7.300l4 4v13H6.500zM13.500 3.700v4h4M9.500 12h5M9.500 15.500h5',
  share: 'M12 14.500V3.800M8 7.500l4-4 4 4M7.500 11H5v9.500h14V11h-2.500',
  save: 'M12 4v10.500M8 10.800l4 4 4-4M5 16.500v4h14v-4',
  again: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.700 3.500v4h-4',
};
export function Icon({ name, size = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

/** The name settles out of the four letters of DNA. */
export function Decoder({ text }) {
  const ref = useRef(null), calm = useCalm();
  useEffect(() => {
    const el = ref.current;
    if (calm || !el) return;
    const begin = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const done = ((now - begin) / 900) * text.length;
      el.textContent = [...text].map((c, i) => (i < done || c === ' ' ? c : 'ACGT'[Math.floor(Math.random() * 4)])).join('');
      if (done < text.length) raf = requestAnimationFrame(step);
    });
    return () => { cancelAnimationFrame(raf); el.textContent = text; };
  }, [text, calm]);
  return (
    <>
      <span className="unseen">{text}</span>
      <span ref={ref} aria-hidden="true">{text}</span>
    </>
  );
}

export const Species = ({ children }) => parts(children).map((p, i) => (p.em ? <em key={i}>{p.t}</em> : p.t));

/** Responsive picture from the media folder. On a phone the small one is sharp enough, whatever its screen says. */
export function Picture({ name, folder = 'photos', ratio, alt, sizes = '(min-width: 900px) 50vw, 100vw', eager, className }) {
  const { media } = usePlatform();
  const base = `media/${folder}/${name}`;
  const [w, h] = (ratio ?? '4/3').split('/').map(Number);
  const small = w >= h ? (folder === 'photos' ? 760 : 560) : Math.round(((folder === 'photos' ? 760 : 560) * w) / h);
  return (
    <picture>
      <source media="(max-width: 700px)" type="image/avif" srcSet={media(`${base}-small.avif`)} />
      <source type="image/avif" srcSet={`${media(`${base}-small.avif`)} ${small}w, ${media(`${base}.avif`)} ${w}w`} sizes={sizes} />
      <img
        className={className} src={media(`${base}-small.webp`)} srcSet={`${media(`${base}-small.webp`)} ${small}w, ${media(`${base}.webp`)} ${w}w`}
        sizes={sizes} width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async"
      />
    </picture>
  );
}

export function CopyEmail({ email, className = 'button plain' }) {
  const [state, setState] = useState('idle');
  useEffect(() => { if (state === 'idle') return; const t = setTimeout(() => setState('idle'), 2600); return () => clearTimeout(t); }, [state]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setState('done'); }
    catch {
      const r = document.createRange(), el = document.getElementById('email-address');
      if (el) { r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      setState('select');
    }
  };
  return (
    <button type="button" className={className} onClick={copy}>
      <Icon name={state === 'done' ? 'check' : 'copy'} size={18} />
      <span aria-live="polite">{state === 'done' ? 'Email copied' : state === 'select' ? 'Selected, now copy it' : 'Copy email'}</span>
    </button>
  );
}
