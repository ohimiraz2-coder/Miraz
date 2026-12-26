// Living pictures and 3D scenes. A still picture is always there first, so nothing waits
// for WebGL, and the picture simply stays if a device cannot run the scene.
import { useEffect, useRef, useState } from 'react';
import { useCalm, whenIdle } from '~/lib/hooks.js';
import { usePlatform } from '~/lib/platform.jsx';
import { sets } from '~/live/sets.js';

const saver = () => navigator.connection?.saveData === true;

/** Runs `make(canvas)` once the canvas is near the screen, then keeps it sized and drawing. */
function useLive({ make, calm, off = false, deps }) {
  const box = useRef(null), canvas = useRef(null), api = useRef(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (off || saver()) return;
    let gone = false, seen = false, raf = 0, last = 0, dpr = Math.min(devicePixelRatio || 1, 1.75), slow = 0, stage = null, size = '';
    const fit = () => {
      const r = box.current?.getBoundingClientRect();
      if (!stage || !r?.width) return;
      const next = `${Math.round(r.width)}x${Math.round(r.height)}@${dpr}`;
      if (next === size) return;
      size = next;
      stage.resize(Math.round(r.width), Math.round(r.height), dpr);
      stage.frame(0.016);
    };
    const step = now => {
      raf = 0;
      if (!stage || !seen || document.hidden) return;
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      if (dt < 0.2) {
        slow += dt > 0.03 ? 1 : slow > 0 ? -1 : 0;
        if (slow > 34 && dpr > 1) { dpr = Math.max(1, dpr - 0.4); slow = 0; fit(); }
      }
      stage.frame(dt);
      raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!stage || raf) return;
      if (calm) { stage.frame(0.016); return; }
      last = performance.now();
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
          const s = await make(canvas.current);
          if (gone) return s.dispose();
          stage = api.current = s;
          fit();
          setLive(true);
          kick();
        } catch { io.disconnect(); }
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
  return { box, canvas, api, live, setLive };
}

/** Sideways drag moves the view, a quick swipe can change the picture. Vertical swipes still scroll the page. */
function useDrag(api, onSwipe) {
  const from = useRef(null);
  return {
    onPointerDown: e => { from.current = { x: e.clientX, y: e.clientY, at: e.clientX, time: e.timeStamp }; e.currentTarget.setPointerCapture?.(e.pointerId); },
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
function Still({ name, ...rest }) {
  const { media } = usePlatform(), [x, y] = sets[name].at;
  return <img className="still photo" src={media(`media/live/${name}-still.webp`)} alt="" style={{ objectPosition: `${x * 100}% ${y * 100}%` }} {...rest} />;
}

/** The view follows the mouse a little. */
function useLook(box, api) {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const look = e => {
      const r = box.current?.getBoundingClientRect();
      if (r && r.bottom > 0) api.current?.point?.(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width)), Math.max(-1, Math.min(1, (r.top + r.height / 2 - e.clientY) / r.height)));
    };
    addEventListener('pointermove', look, { passive: true });
    return () => removeEventListener('pointermove', look);
  }, []);
}

/** The large living picture at the top of the page. */
export function HeroStage({ state, next, label, onSwipe, onShow }) {
  const { media } = usePlatform();
  const calm = useCalm(), want = useRef(state), still = useRef(state);
  want.current = state;
  const { box, canvas, api, live, setLive } = useLive({
    off: calm, deps: [calm],
    make: async c => (await import('~/live/stage.js')).createStage(c, { media, start: want.current, small: innerWidth < 700 }),
  });
  if (!live) still.current = state; // once it moves, the still photos are not needed any more
  useEffect(() => {
    if (!live) return onShow(state);
    api.current.go(state).then(() => want.current === state && onShow(state), () => setLive(false));
    const t = setTimeout(() => api.current?.warm(next), 1800);
    return () => clearTimeout(t);
  }, [state, next, live]);
  useLook(box, api);
  const drag = useDrag(api, onSwipe);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} {...drag}>
      <Still name={still.current} fetchPriority="high" draggable="false" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Large scene at the top of a case study. */
export function SceneStage({ name, label }) {
  const { media } = usePlatform();
  const calm = useCalm(), photo = name in sets;
  const { box, canvas, api, live } = useLive({
    calm, off: calm && photo, deps: [name, calm],
    make: async c => (photo ? (await import('~/live/stage.js')).createStage(c, { media, start: name, small: innerWidth < 700 }) : (await import('~/three/diorama.js')).stageScene(c, name, { still: calm })),
  });
  useLook(box, api);
  const drag = useDrag(api);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} data-photo={photo || undefined} {...drag}>
      {photo ? <Still name={name} /> : <img className="still" src={media(`media/scenes/${name}.webp`)} alt="" width="1400" height="1050" />}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Small scene on a project card. All cards share one renderer. */
export function CardScene({ name }) {
  const { media } = usePlatform();
  const calm = useCalm(), box = useRef(null), canvas = useRef(null), photo = name in sets;
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (calm || saver()) return;
    let handle = null, gone = false, seen = false, asked = false;
    const size = () => {
      const r = box.current?.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
      if (handle && r?.width) handle.size(Math.round(r.width * d), Math.round(r.height * d));
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (handle) { handle.visible = seen; return; }
      if (!seen || asked) return;
      asked = true;
      (photo ? import('~/live/cards.js') : import('~/three/diorama.js')).then(({ show }) => {
        if (gone) return;
        const wide = box.current.clientWidth * Math.min(devicePixelRatio || 1, 1.5) > 760; // the large card needs the large photo
        handle = show(canvas.current, name, { media, small: !wide, onReady: () => !gone && setLive(true) });
        size();
        handle.visible = seen;
      }).catch(() => {});
    }, { rootMargin: '80px' });
    const ro = new ResizeObserver(size);
    const near = v => () => { if (handle) handle.near = v; };
    const on = near(true), off = near(false), el = box.current;
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
    io.observe(el); ro.observe(el);
    return () => { gone = true; io.disconnect(); ro.disconnect(); el.removeEventListener('pointerenter', on); el.removeEventListener('pointerleave', off); handle?.remove(); setLive(false); };
  }, [name, calm]);
  return (
    <div className="stage" ref={box} data-live={live} data-photo={photo || undefined}>
      {photo ? <Still name={name} loading="lazy" decoding="async" /> : <img className="still" src={media(`media/scenes/${name}.webp`)} alt="" width="1400" height="1050" loading="lazy" decoding="async" />}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
