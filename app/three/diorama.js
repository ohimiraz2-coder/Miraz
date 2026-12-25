// Draws the project scenes. All cards share one WebGL renderer, so six live
// scenes on a page cost a single graphics context.
import { PerspectiveCamera } from 'three';
import { createRenderer, disposeTree } from './kit.js';
import { scenes } from './scenes.js';

const FOV = 24;

export function build(name) {
  const s = scenes[name]();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 80);
  const actor = {
    time: 0, yaw: 0, push: 0,
    draw(renderer, w, h, dt, { still = false } = {}) {
      dt = Math.max(0, Math.min(dt, 0.06));
      actor.time += dt;
      const t = still ? 6.1 : actor.time;
      s.wind.time.value = t;
      s.update?.(t);
      actor.push *= Math.pow(0.05, dt);
      actor.yaw += actor.push * dt;
      s.world.rotation.y = actor.yaw + (still ? 0 : 0.13 * Math.sin(t * 0.4));
      const f = Math.tan((FOV * Math.PI) / 360), aspect = w / h;
      const d = Math.max(s.view.box[1] / 2 / f, s.view.box[0] / 2 / f / aspect);
      const c = Math.cos(s.view.elev);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      camera.position.set(s.view.at.x + Math.sin(s.view.azim) * c * d, s.view.at.y + Math.sin(s.view.elev) * d, s.view.at.z + Math.cos(s.view.azim) * c * d);
      camera.lookAt(s.view.at);
      renderer.render(s.scene, camera);
    },
    turn(dx) { actor.push = Math.max(-6, Math.min(6, actor.push + dx)); },
    dispose() { disposeTree(s.scene); },
  };
  return actor;
}

let shared = null;

/** Register a 2D canvas to be painted with a scene. Returns a handle. */
export function show(canvas, name, { onReady } = {}) {
  shared ??= createShared();
  return shared.add(canvas, name, onReady);
}

function createShared() {
  const gl = document.createElement('canvas');
  const renderer = createRenderer(gl);
  const items = new Set();
  let raf = 0, last = 0, slow = 0, w0 = 0, h0 = 0, odd = false;

  function loop(now) {
    raf = requestAnimationFrame(loop);
    odd = !odd;
    if (odd) return; // thirty frames a second is plenty for these
    const dt = Math.max(0, Math.min(0.06, (now - last) / 1000 || 0.033));
    last = now;
    let drew = 0;
    const begin = performance.now();
    for (const it of items) {
      if (!it.visible || (slow > 40 && !it.near)) continue;
      paint(it, dt);
      drew++;
    }
    if (!drew && ![...items].some(i => i.visible)) { cancelAnimationFrame(raf); raf = 0; }
    slow = Math.max(0, Math.min(60, slow + (performance.now() - begin > 24 ? 1 : -1)));
  }

  function paint(it, dt) {
    const w = it.canvas.width, h = it.canvas.height;
    if (!w || !h) return;
    if (w0 !== w || h0 !== h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); w0 = w; h0 = h; }
    it.actor ??= build(it.name);
    it.actor.draw(renderer, w, h, dt);
    it.ctx.clearRect(0, 0, w, h);
    it.ctx.drawImage(gl, 0, 0);
    if (!it.ready) { it.ready = true; it.onReady?.(); }
  }

  return {
    add(canvas, name, onReady) {
      const it = { canvas, name, onReady, ctx: canvas.getContext('2d'), visible: false, near: false, ready: false };
      items.add(it);
      return {
        set visible(v) { it.visible = v; if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } },
        set near(v) { it.near = v; },
        size(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
        remove() {
          items.delete(it); it.actor?.dispose();
          if (!items.size) { cancelAnimationFrame(raf); raf = 0; renderer.dispose(); renderer.forceContextLoss?.(); shared = null; }
        },
      };
    },
  };
}

/** One large scene on its own canvas, for a case study page. */
export function stageScene(canvas, name, { still = false } = {}) {
  const renderer = createRenderer(canvas);
  const actor = build(name);
  let w = 1, h = 1;
  return {
    resize(cw, ch, dpr) { w = cw; h = ch; renderer.setPixelRatio(dpr); renderer.setSize(cw, ch, false); },
    frame(dt) { actor.draw(renderer, w, h, dt, { still }); },
    turn: actor.turn,
    dispose() { actor.dispose(); renderer.dispose(); },
  };
}
