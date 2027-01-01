// The small living pictures on the project cards. All cards share one WebGL context.
import { createEngine } from './engine.js';
import { path, ZOOM } from './stage.js';
import { filesOf, sets } from './sets.js';

let shared = null;

/** Paints a living picture on a 2D canvas. Returns a handle. */
export function show(canvas, name, { media, small = true, light = false, busy, onReady } = {}) {
  shared ??= create(light);
  return shared.add(canvas, name, media, small, onReady, busy);
}

function create(light) {
  const gl = document.createElement('canvas'), engine = createEngine(gl, { light }), items = new Set();
  let raf = 0, last = 0, odd = false, slow = 0;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    odd = !odd;
    if (odd) return; // thirty frames a second is plenty here
    const dt = Math.max(0, Math.min(0.06, (now - last) / 1000 || 0.033)), begin = performance.now();
    last = now;
    for (const it of items) if (it.visible && it.art && (slow < 40 || it.near) && !it.busy?.()) paint(it, dt);
    if (![...items].some(it => it.visible)) { cancelAnimationFrame(raf); raf = 0; }
    slow = Math.max(0, Math.min(60, slow + (performance.now() - begin > 24 ? 1 : -1)));
  }
  function paint(it, dt) {
    const { width: w, height: h } = it.canvas;
    if (!w || !h) return;
    it.age += dt;
    it.lift += ((it.near ? 1 : 0) - it.lift) * (1 - Math.pow(0.04, dt));
    const k = sets[it.name].turn ?? 1, [ex, ey, ez] = path(it.age, 1 + 0.5 * it.lift), eye = [ex * k, ey * k, ez / k];
    engine.draw([{ art: it.art, set: sets[it.name], time: it.age + 3, eye, zoom: ZOOM, breeze: Math.min(1, it.age / 1.8) }], w, h);
    it.ctx.clearRect(0, 0, w, h);
    it.ctx.drawImage(gl, 0, 0);
    if (!it.ready) { it.ready = true; it.onReady?.(); }
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  return {
    add(canvas, name, media, small, onReady, busy) {
      const it = { canvas, name, onReady, busy, ctx: canvas.getContext('2d'), art: null, age: 0, lift: 0, visible: false, near: false, ready: false };
      items.add(it);
      engine.load(name, filesOf(name, small).map(media)).then(art => { it.art = art; if (it.visible) wake(); }, () => {});
      return {
        set visible(v) { it.visible = v; if (v) wake(); },
        set near(v) { it.near = v; },
        size(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
        remove() {
          items.delete(it);
          if (![...items].some(x => x.name === name)) engine.drop(name);
          if (!items.size) { cancelAnimationFrame(raf); raf = 0; engine.dispose(); shared = null; }
        },
      };
    },
  };
}
