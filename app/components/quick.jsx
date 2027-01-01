// "Meet me in 30 seconds": six full screen cards, five seconds each. Tap to go on, hold to
// stop, swipe down to close. Loaded only when somebody opens it.
import { useEffect, useRef, useState } from 'react';
import content, { person, projects } from '~/lib/content.js';
import { useCalm } from '~/lib/hooks.js';
import { Go, usePlatform } from '~/lib/platform.jsx';
import { CvButton } from '~/sections/hero.jsx';
import { Icon } from './bits.jsx';

const { slides, title } = content.quick, last = slides.length - 1;
const inWords = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? n;
const papers = inWords(projects.filter(p => p.status.startsWith('Under review')).length);
const text = t => t.replace('{papers}', papers);

function Slide({ s, on }) {
  const { media } = usePlatform(), src = s.image && media(s.image);
  return (
    <div className="quick-slide" data-kind={s.kind} data-on={on} aria-hidden={!on}>
      {src && (
        <picture>
          <source type="image/avif" srcSet={`${src}.avif`} />
          <img src={`${src}.webp`} alt="" draggable="false" style={s.ratio && { aspectRatio: s.ratio }} />
        </picture>
      )}
      {s.kind === 'end' && <picture><source type="image/avif" srcSet={media('media/plants/barley-two-gold.avif')} /><img src={media('media/plants/barley-two-gold.webp')} alt="" draggable="false" /></picture>}
      <div className="quick-text">
        <p className="quick-title">{text(s.title)}</p>
        <p>{text(s.text)}</p>
      </div>
    </div>
  );
}

export function Quick({ onClose }) {
  const dialog = useRef(null), finger = useRef(null);
  const [at, setAt] = useState(0), [hold, setHold] = useState(false);
  const { media } = usePlatform(), calm = useCalm(), now = slides[at];
  useEffect(() => { dialog.current.showModal(); }, []);
  const close = () => dialog.current?.close();
  const go = by => setAt(i => Math.max(0, Math.min(last, i + by)));
  const touch = {
    onPointerDown: e => { finger.current = { x: e.clientX, y: e.clientY, time: e.timeStamp, moved: false }; setHold(true); },
    onPointerMove: e => { const f = finger.current; if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 14) f.moved = true; },
    onPointerUp: e => {
      const f = finger.current; finger.current = null; setHold(false);
      if (!f) return;
      const dx = e.clientX - f.x, dy = e.clientY - f.y;
      if (dy > 80 && dy > 1.3 * Math.abs(dx)) return close();
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) return go(dx < 0 ? 1 : -1);
      if (f.moved || e.timeStamp - f.time > 380) return; // it was held to read, not tapped
      const r = e.currentTarget.getBoundingClientRect();
      go(e.clientX - r.left < r.width * 0.32 ? -1 : 1);
    },
    onPointerCancel: () => { finger.current = null; setHold(false); },
  };
  return (
    <dialog
      ref={dialog} className="quick" aria-label={title} onClose={onClose}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
    >
      <button type="button" className="round quick-side" onClick={() => go(-1)} disabled={at === 0} aria-label="Back"><Icon name="prev" /></button>
      <div className="quick-card" data-hold={hold || undefined}>
        <div className="quick-slides" {...touch}>
          {slides.map((s, i) => Math.abs(i - at) < 2 && <Slide key={i} s={s} on={i === at} />)}
        </div>
        <div className="quick-top">
          <div className="quick-bars" aria-hidden="true">
            {slides.map((_, i) => <span key={i} data-done={i < at || undefined}>{i === at && <i key={at} data-run={!calm || undefined} onAnimationEnd={() => go(1)} />}</span>)}
          </div>
          <div className="quick-head">
            <picture><source type="image/avif" srcSet={media('media/face.avif')} /><img src={media('media/face.webp')} width="38" height="38" alt="" /></picture>
            <p><b>{person.name}</b><span className="unseen">, card {at + 1} of {slides.length}</span></p>
            <button type="button" className="round bare" onClick={close} aria-label="Close"><Icon name="close" /></button>
          </div>
        </div>
        <p className="unseen" aria-live="polite">{text(now.title)}. {text(now.text)}</p>
        {now.kind === 'end' && (
          <div className="quick-end">
            <Go to="/#contact" className="button white" onClick={close}>Work with me</Go>
            <CvButton className="button ghost" />
          </div>
        )}
      </div>
      <button type="button" className="round quick-side" onClick={() => go(1)} disabled={at === last} aria-label="Next"><Icon name="next" /></button>
    </dialog>
  );
}
