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

/** Responsive picture from the media folder. */
export function Picture({ name, folder = 'photos', ratio, alt, sizes = '(min-width: 900px) 50vw, 100vw', eager, className }) {
  const { media } = usePlatform();
  const base = `media/${folder}/${name}`;
  const [w, h] = (ratio ?? '4/3').split('/').map(Number);
  const small = w >= h ? (folder === 'photos' ? 760 : 560) : Math.round(((folder === 'photos' ? 760 : 560) * w) / h);
  return (
    <img
      className={className} src={media(`${base}-small.webp`)} srcSet={`${media(`${base}-small.webp`)} ${small}w, ${media(`${base}.webp`)} ${w}w`}
      sizes={sizes} width={w} height={h} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async"
    />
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
