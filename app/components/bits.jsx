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
        <path d="M16 8.6c3 3.4 3.4 8.3 0 13.4-3.4-5.1-3-10 0-13.4Z" />
        <path d="M8.6 12.2c4 1.8 6.2 6 5.7 11.6-4.7-2.4-7-6.6-5.7-11.6Z" />
        <path d="M23.4 12.2c-4 1.8-6.2 6-5.7 11.6 4.7-2.4 7-6.6 5.7-11.6Z" />
      </g>
    </svg>
  );
}

const paths = {
  close: 'M5 5l14 14M19 5 5 19',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 5l11 7-11 7z',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  check: 'M4 12.5l5 5L20 6.5',
  sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z',
  work: 'M12 21v-9M12 12.5c0-4.2 3-7.5 8.5-7.5 0 5-3.2 7.5-8.5 7.5ZM12 15.5c0-3.2-2.6-5.8-7.5-5.8 0 4 2.8 5.8 7.5 5.8Z',
  about: 'M12 11.8a3.9 3.9 0 1 0 0-7.8 3.9 3.9 0 0 0 0 7.8ZM4.5 20.3c.7-3.7 3.6-5.7 7.5-5.7s6.8 2 7.5 5.7',
  reviews: 'M4 5h16v11.5h-9L6.5 20.3v-3.8H4zM8 9.3h8M8 12.5h5',
  contact: 'M3.5 6h17v12.5h-17zM4 6.7l8 6.3 8-6.3',
  people: 'M9 11.3a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 19.7c.6-3.5 3.1-5.4 6.5-5.4s5.9 1.9 6.5 5.4M16 4.6a3.4 3.4 0 0 1 0 6.4M18.3 14.9c1.8.8 2.9 2.5 3.2 4.8',
  badge: 'M3.5 5h17v14.5h-17zM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5.9 16.4c.4-1.7 1.5-2.6 3.1-2.6s2.7.9 3.1 2.6M15 9.5h2.8M15 13h2.8',
  paper: 'M6.5 3.5h7.3l4 4v13H6.5zM13.5 3.7v4h4M9.5 12h5M9.5 15.5h5',
  share: 'M12 14.5V3.8M8 7.5l4-4 4 4M7.5 11H5v9.5h14V11h-2.5',
  dna: 'M7 3c0 6.5 10 5.5 10 12v6M17 3c0 6.5-10 5.5-10 12v6M8 6h8M8 18h8',
  save: 'M12 4v10.5M8 10.8l4 4 4-4M5 16.5v4h14v-4',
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
