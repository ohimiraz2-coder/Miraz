// Shows one living picture at a time and flies through it into the next one.
import { createEngine } from './engine.js';
import { filesOf, sets } from './sets.js';

export const ZOOM = 1.08; // the still photo is enlarged by the same amount, so the change to 3D cannot be seen
const FLY = 1.6;
const clamp = x => Math.max(0, Math.min(1, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/** The camera begins where the photo was taken, sways a little and moves slowly forward. */
export const path = (t, reach = 1) => [0.017 * reach * Math.sin(t * 0.42), 0.008 * reach * Math.sin(t * 0.31), 0.06 * (1 - Math.cos(t * 0.24))];

export async function createStage(canvas, { media, start, small = false, light = false }) {
  const engine = createEngine(canvas, { light }), reach = light ? 2.2 : 1; // a phone is tilted, a mouse only passes by
  let w = 1, h = 1, clock = 0, T = FLY, now = null, last = null, asked = start, gone = false;
  let aimX = 0, aimY = 0, lookX = 0, lookY = 0, pull = 0;

  const load = name => engine.load(name, filesOf(name, small).map(media));
  const open = async name => ({ name, set: sets[name], art: await load(name), age: 0 });
  try { now = await open(start); } catch (e) { engine.dispose(); throw e; }

  const camera = p => { const [x, y, z] = path(p.age), k = p.set.turn ?? 1; return [(x + lookX * 0.013 * reach + pull) * k, (y + lookY * 0.007 * reach) * k, z / k]; };

  return {
    async go(name) {
      asked = name;
      if (name === now.name) return;
      const next = await open(name);
      if (gone || asked !== name || name === now.name) return;
      if (last) engine.drop(last.name);
      last = now; now = next; T = 0;
    },
    /** Loads the next picture ahead of time. */
    warm(name) { load(name).catch(() => {}); },
    point(x, y) { aimX = x; aimY = y; },
    /** True while something quick happens: a flight, or a finger on the picture. */
    busy: () => Boolean(last) || Math.abs(pull) > 0.001,
    turn(dx) { pull = Math.max(-0.022, Math.min(0.022, pull - dx * 0.0016)); },
    resize(cw, ch, dpr = 1) { w = Math.max(1, Math.round(cw * dpr)); h = Math.max(1, Math.round(ch * dpr)); },
    frame(dt) {
      dt = Math.max(0, Math.min(dt, 0.05));
      clock += dt; T += dt; now.age += dt;
      const k = clamp(T / FLY), follow = 1 - Math.pow(0.05, dt);
      lookX += (aimX - lookX) * follow; lookY += (aimY - lookY) * follow;
      pull *= Math.pow(0.25, dt);
      const back = (1 - k) * (1 - k);
      const layers = [{ art: now.art, set: now.set, time: clock, eye: camera(now), zoom: ZOOM * (1 + (last ? 0.14 * back : 0)), blur: last ? 7 * back : 0, breeze: smooth(now.age / 1.8) }];
      if (last) {
        last.age += dt;
        const eye = camera(last);
        eye[2] += 0.62 * k * k * (1.6 - 0.6 * k);
        layers.push({ art: last.art, set: last.set, time: clock, eye, zoom: ZOOM, blur: 5 * k * k, breeze: 1, gone: Math.max(0.001, smooth(k)) });
        if (k >= 1) { layers.pop(); if (last.name !== now.name) engine.drop(last.name); last = null; }
      }
      engine.draw(layers, w, h);
    },
    dispose() { gone = true; engine.dispose(); },
  };
}
