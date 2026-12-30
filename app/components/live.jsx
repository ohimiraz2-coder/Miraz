// Living pictures and 3D scenes. A still picture is always there first, so nothing waits
// for WebGL, and the picture simply stays if a device cannot run the scene.
import { useEffect, useRef, useState } from 'react';
import { useCalm, whenIdle } from '~/lib/hooks.js';
import { usePlatform } from '~/lib/platform.jsx';
import { sets } from '~/live/sets.js';

const saver = () => navigator.connection?.saveData === true;
/** Phones and tablets draw a lighter version, thirty times a second, and never while the page is being scrolled. */
export const onPhone = () => matchMedia('(pointer: coarse), (max-width: 700px)').matches;

let moved = 0;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { moved = performance.now(); }, { passive: true, capture: true });
const scrolling = () => performance.now() - moved < 160;

// A device that was too slow for the moving pictures is not asked again during this visit.
const TIRED = 'still-pictures';
const tired = () => { try { return sessionStorage.getItem(TIRED) === 'yes'; } catch { return false; } };
const giveUp = () => { try { sessionStorage.setItem(TIRED, 'yes'); } catch { /* nothing to remember it with */ } };

/** Runs `make(canvas)` once the canvas is near the screen, then keeps it sized and drawing. `asked`: somebody pressed a button for it. `rest` is true when only the still picture will be shown. */
function useLive({ make, calm, off = false, asked = false, deps }) {
  const box = useRef(null), canvas = useRef(null), api = useRef(null);
  const [live, setLive] = useState(false), [rest, setRest] = useState(false);
  useEffect(() => {
    if (off) return;
    if (!asked && (saver() || tired())) { setRest(true); return; }
    const easy = onPhone(), sharp = easy ? [1.6, 1.25, 1] : [1.75, 1.35, 1];
    let gone = false, seen = false, raf = 0, last = 0, tick = 0, level = 0, slow = 0, stage = null, size = '';
    const fit = () => {
      const r = box.current?.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, sharp[level]);
      if (!stage || !r?.width) return;
      const next = `${Math.round(r.width)}x${Math.round(r.height)}@${dpr}`;
      if (next === size) return;
      size = next;
      stage.resize(Math.round(r.width), Math.round(r.height), dpr);
      stage.frame(0.016);
    };
    const quit = () => { giveUp(); io.disconnect(); stage?.dispose(); stage = api.current = null; setLive(false); setRest(true); };
    const step = now => {
      raf = 0;
      if (!stage || !seen || document.hidden) return;
      raf = requestAnimationFrame(step);
      const gap = now - tick, end = level === sharp.length - 1;
      tick = now;
      // slow: less sharp, step by step. Still slow without any sharpness left to give: the photo rests.
      // A window behind another one is woken only once a second. That is not slow, so it does not count
      slow = Math.max(0, slow + (gap > 700 ? 0 : gap > 110 ? 5 : gap > (end ? 60 : easy ? 42 : 27) ? 1 : -0.5));
      if (slow > 32) { slow = 0; if (end) { cancelAnimationFrame(raf); quit(); return; } level = gap > 110 ? sharp.length - 1 : level + 1; fit(); }
      if (easy && scrolling()) { last = now; return; }
      if (easy && !stage.busy?.() && now - last < 30) return;
      stage.frame(Math.max(0, (now - last) / 1000));
      last = now;
    };
    const kick = () => {
      if (!stage || raf) return;
      if (calm) { stage.frame(0.016); return; }
      last = tick = performance.now();
      raf = requestAnimationFrame(step);
    };
    let cancel = () => {};
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!seen) return;
      if (stage) return kick();
      cancel();
      cancel = whenIdle(async () => {
        try {
          const s = await make(canvas.current, easy);
          if (gone) return s.dispose();
          stage = api.current = s;
          fit();
          setLive(true);
          kick();
        } catch { io.disconnect(); if (!gone) setRest(true); }
      });
    }, { rootMargin: '120px' });
    const ro = new ResizeObserver(fit);
    io.observe(box.current);
    ro.observe(box.current);
    document.addEventListener('visibilitychange', kick);
    return () => {
      gone = true; cancel(); io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', kick);
      stage?.dispose(); api.current = null; setLive(false);
    };
  }, deps);
  return { box, canvas, api, live, setLive, rest };
}

/** Sideways drag moves the view, a quick swipe can change the picture. Vertical swipes still scroll the page. */
function useDrag(api, onSwipe) {
  const from = useRef(null);
  return {
    onPointerDown: e => { if (e.target.closest('button')) return; from.current = { x: e.clientX, y: e.clientY, at: e.clientX, time: e.timeStamp }; e.currentTarget.setPointerCapture?.(e.pointerId); },
    onPointerMove: e => { const f = from.current; if (!f) return; api.current?.turn((e.clientX - f.at) * (onSwipe ? 0.6 : 0.05)); f.at = e.clientX; },
    onPointerUp: e => {
      const f = from.current; from.current = null;
      const dx = f ? e.clientX - f.x : 0;
      if (f && Math.abs(dx) > 44 && Math.abs(dx) > 1.4 * Math.abs(e.clientY - f.y) && (e.pointerType === 'touch' || e.timeStamp - f.time < 500)) onSwipe?.(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => { from.current = null; },
  };
}

/** The photo as it was taken, cropped exactly like its living version. */
function Still({ name, card = false, ...rest }) {
  const { media } = usePlatform(), [x, y] = sets[name].at, base = media(`media/live/${name}`);
  return (
    <picture>
      {card && <source media="(max-width: 639px)" type="image/avif" srcSet={`${base}-card.avif`} />}
      {card && <source media="(max-width: 639px)" srcSet={`${base}-card.webp`} />}
      <source type="image/avif" srcSet={`${base}-still.avif`} />
      <img className="still photo" src={`${base}-still.webp`} alt="" style={{ objectPosition: `${x * 100}% ${y * 100}%` }} {...rest} />
    </picture>
  );
}

/** The picture of a drawn 3D scene. */
function Drawn({ name, sizes, ...rest }) {
  const { media } = usePlatform(), base = media(`media/scenes/${name}`);
  return (
    <picture>
      <source type="image/avif" srcSet={`${base}-small.avif 720w, ${base}.avif 1400w`} sizes={sizes} />
      <img className="still" src={`${base}.webp`} alt="" width="1400" height="1050" {...rest} />
    </picture>
  );
}

/** The view follows the mouse a little, or the phone when it is tilted. */
function useLook(box, api) {
  useEffect(() => {
    const point = (x, y) => api.current?.point?.(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const look = e => {
        const r = box.current?.getBoundingClientRect();
        if (r && r.bottom > 0) point((e.clientX - r.left - r.width / 2) / r.width, (r.top + r.height / 2 - e.clientY) / r.height);
      };
      addEventListener('pointermove', look, { passive: true });
      return () => removeEventListener('pointermove', look);
    }
    // iPhones ask for permission first, which would only disturb here
    const Tilt = window.DeviceOrientationEvent;
    if (!Tilt || typeof Tilt.requestPermission === 'function') return;
    let base = null;
    const tilt = ({ beta, gamma }) => {
      if (beta === null || gamma === null) return;
      base ??= [gamma, beta];
      const dx = gamma - base[0], dy = beta - base[1];
      base = [base[0] + dx * 0.015, base[1] + dy * 0.015]; // however the phone is held soon counts as straight
      if (!scrolling()) point(dx / 16, dy / 16);
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? addEventListener('deviceorientation', tilt) : removeEventListener('deviceorientation', tilt)));
    io.observe(box.current);
    return () => { io.disconnect(); removeEventListener('deviceorientation', tilt); };
  }, []);
}

/** The large living picture at the top of the page. */
export function HeroStage({ state, next, label, onSwipe, onShow }) {
  const { media } = usePlatform();
  const calm = useCalm(), want = useRef(state), still = useRef(state);
  want.current = state;
  const { box, canvas, api, live, setLive, rest } = useLive({
    off: calm, deps: [calm],
    make: async (c, light) => (await import('~/live/stage.js')).createStage(c, { media, start: want.current, small: light || innerWidth < 700, light }),
  });
  if (!live) still.current = state; // once it moves, the still photos are not needed any more
  useEffect(() => {
    if (!live) return onShow(state);
    api.current.go(state).then(() => want.current === state && onShow(state), () => setLive(false));
    const t = setTimeout(() => api.current?.warm(next), 2600);
    return () => clearTimeout(t);
  }, [state, next, live]);
  useLook(box, api);
  const drag = useDrag(api, onSwipe);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} data-rest={rest || undefined} {...drag}>
      <Still key={still.current} name={still.current} fetchPriority="high" draggable="false" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Large scene at the top of a case study. On a phone a drawn scene starts with a tap, because it is heavy. */
export function SceneStage({ name, label }) {
  const { media } = usePlatform();
  const calm = useCalm(), photo = name in sets, [wanted, setWanted] = useState(photo), [phone, setPhone] = useState(false);
  useEffect(() => { const p = onPhone(); setPhone(p); if (!p) setWanted(true); }, []);
  const { box, canvas, api, live, rest } = useLive({
    calm, off: (calm && photo) || !wanted, asked: phone && !photo, deps: [name, calm, wanted],
    make: async (c, light) => (photo ? (await import('~/live/stage.js')).createStage(c, { media, start: name, small: light || innerWidth < 700, light }) : (await import('~/three/diorama.js')).stageScene(c, name, { still: calm })),
  });
  useLook(box, api);
  const drag = useDrag(api);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} data-photo={photo || undefined} {...drag}>
      {photo ? <Still name={name} fetchPriority="high" /> : <Drawn name={name} sizes="(min-width: 1000px) 900px, 100vw" fetchPriority="high" />}
      <canvas ref={canvas} aria-hidden="true" />
      {phone && !photo && !live && !rest && <button type="button" className="button small spin" disabled={wanted} onClick={() => setWanted(true)}>{wanted ? 'One moment' : 'Turn it in 3D'}</button>}
    </div>
  );
}

/** Small scene on a project card. All cards share one renderer. On phones only the photos move, one at a time. */
export function CardScene({ name }) {
  const { media } = usePlatform();
  const calm = useCalm(), box = useRef(null), canvas = useRef(null), photo = name in sets;
  const [live, setLive] = useState(false);
  useEffect(() => {
    const easy = onPhone();
    if (calm || saver() || tired() || (easy && !photo)) return;
    let handle = null, gone = false, seen = false, asked = false, wait = 0;
    const size = () => {
      const r = box.current?.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
      if (handle && r?.width) handle.size(Math.round(r.width * d), Math.round(r.height * d));
    };
    const start = () => {
      if (asked || !seen || gone) return;
      asked = true;
      (photo ? import('~/live/cards.js') : import('~/three/diorama.js')).then(({ show }) => {
        if (gone) return;
        const wide = !easy && box.current.clientWidth * Math.min(devicePixelRatio || 1, 1.5) > 760; // the large card needs the large photo
        handle = show(canvas.current, name, { media, small: !wide, light: easy, busy: () => easy && scrolling(), onReady: () => !gone && setLive(true) });
        size();
        handle.visible = seen;
      }).catch(() => {});
    };
    const io = new IntersectionObserver(([e]) => {
      seen = easy ? e.intersectionRatio >= 0.7 : e.isIntersecting;
      if (handle) { handle.visible = seen; return; }
      clearTimeout(wait);
      if (seen) wait = setTimeout(start, easy ? 500 : 120); // whoever scrolls past does not need it
    }, easy ? { threshold: [0, 0.7] } : { rootMargin: '80px' });
    const ro = new ResizeObserver(size);
    const near = v => () => { if (handle) handle.near = v; };
    const on = near(true), off = near(false), el = box.current;
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
    io.observe(el); ro.observe(el);
    return () => { gone = true; clearTimeout(wait); io.disconnect(); ro.disconnect(); el.removeEventListener('pointerenter', on); el.removeEventListener('pointerleave', off); handle?.remove(); setLive(false); };
  }, [name, calm]);
  return (
    <div className="stage" ref={box} data-live={live} data-photo={photo || undefined}>
      {photo ? <Still name={name} card loading="lazy" decoding="async" /> : <Drawn name={name} sizes="(min-width: 640px) 33vw, 84vw" loading="lazy" decoding="async" />}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
