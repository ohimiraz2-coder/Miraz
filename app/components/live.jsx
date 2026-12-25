// Live 3D. A still picture is always there first, so nothing waits for WebGL,
// and the picture simply stays if a device cannot run the scene.
import { useEffect, useRef, useState } from 'react';
import { useCalm, whenIdle } from '~/lib/hooks.js';
import { usePlatform } from '~/lib/platform.jsx';

const saver = () => navigator.connection?.saveData === true;

/** Runs `make(canvas)` once the canvas is near the screen, then keeps it sized and drawing. */
function useLive({ make, calm, deps }) {
  const box = useRef(null), canvas = useRef(null), api = useRef(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (saver()) return;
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
  return { box, canvas, api, live };
}

/** Sideways drag turns the model. Vertical swipes still scroll the page. */
function useDrag(api, onTouch) {
  const x = useRef(null);
  return {
    onPointerDown: e => { x.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId); onTouch?.(); },
    onPointerMove: e => { if (x.current === null) return; api.current?.turn((e.clientX - x.current) * 0.05); x.current = e.clientX; },
    onPointerUp: () => { x.current = null; },
    onPointerCancel: () => { x.current = null; },
  };
}

export function HeroStage({ state, label, onTouch }) {
  const { media } = usePlatform();
  const calm = useCalm(), want = useRef(state);
  want.current = state;
  const { box, canvas, api, live } = useLive({
    calm, deps: [calm],
    make: async c => (await import('~/three/stage.js')).createStage(c, { still: calm, start: want.current }),
  });
  useEffect(() => { api.current?.go(state); if (calm) api.current?.frame(0.016); }, [state, live, calm]);
  const drag = useDrag(api, onTouch);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} {...drag}>
      <img className="still" src={media(`media/scenes/stage-${state}.webp`)} alt="" width="1200" height="1200" fetchPriority="high" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Large scene at the top of a case study. */
export function SceneStage({ name, label }) {
  const { media } = usePlatform();
  const calm = useCalm();
  const { box, canvas, api, live } = useLive({
    calm, deps: [name, calm],
    make: async c => (await import('~/three/diorama.js')).stageScene(c, name, { still: calm }),
  });
  const drag = useDrag(api);
  return (
    <div className="stage" ref={box} role="img" aria-label={label} data-live={live} {...drag}>
      <img className="still" src={media(`media/scenes/${name}.webp`)} alt="" width="1400" height="1050" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

/** Small scene on a project card. All cards share one renderer. */
export function CardScene({ name }) {
  const { media } = usePlatform();
  const calm = useCalm(), box = useRef(null), canvas = useRef(null);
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
      import('~/three/diorama.js').then(({ show }) => {
        if (gone) return;
        handle = show(canvas.current, name, { onReady: () => !gone && setLive(true) });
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
    <div className="stage" ref={box} data-live={live}>
      <img className="still" src={media(`media/scenes/${name}.webp`)} alt="" width="1400" height="1050" loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
