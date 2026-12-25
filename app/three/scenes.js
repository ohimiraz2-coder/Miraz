// Six small dioramas, one per project. Each returns { scene, view, update(time) }.
import {
  BoxGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, Quaternion, Scene, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import {
  addLight, blade, bladeGeometry, clamp01, dye, facing, grains, groundShadow, kernelGeometry, matte, merge, random, scatter,
  slabGeometry, smooth, solid, spikeGeometry, tone,
} from './kit.js';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);
const m4 = new Matrix4(), q0 = new Quaternion(), pv = V(), sv = V();

function start({ box = [7.4, 6], at = [0, 0.75, 0], elev = 0.4, azim = 0.55, floor = -0.62 } = {}) {
  const scene = new Scene(), world = new Group(), wind = { time: { value: 0 }, force: { value: 0.02 } };
  addLight(scene, { reach: 5, map: 1024 });
  scene.add(world, groundShadow(24, floor, 0.13));
  return { scene, world, wind, view: { box, at: V(...at), elev, azim } };
}

function ground(world, w = 6.4, d = 4.6, top = tone.soil, under = tone.subsoil, h = 0.24) {
  const a = solid(slabGeometry(w, d, h, 0.26), top, { roughness: 1 });
  const b = solid(slabGeometry(w, d, 0.38, 0.26), under, { roughness: 1 });
  b.position.y = -h + 0.01;
  world.add(a, b);
}

function water(w, d, color = tone.water) {
  const m = solid(slabGeometry(w, d, 0.07, 0.16), color, { roughness: 0.12, cast: false });
  m.position.y = 0.045;
  return m;
}

const stalk = (h, r = 0.02) => { const g = new CylinderGeometry(r * 0.75, r, h, 6, 4, true); g.translate(0, h / 2, 0); return g; };
const turned = (g, y, x = 0, z = 0) => g.applyMatrix4(m4.makeRotationFromQuaternion(q0.setFromAxisAngle(V(0, 1, 0), y)).setPosition(x, 0, z));

/** Stem and leaves of one cereal plant, without its head. */
function cerealBody(h = 1.4, leaf = 0.95, color = tone.leaf) {
  const parts = [dye(stalk(h, 0.026), color)];
  [[0.16, 0.4], [0.36, 3.3], [0.58, 1.9]].forEach(([y, a], i) => {
    const b = dye(bladeGeometry(leaf * (1 - i * 0.12), 0.045, 0.72, 0.66, 7), mix(color, tone.lime, 0.12 * i));
    b.rotateY(a); b.translate(0, h * y, 0); parts.push(b);
  });
  return merge(parts);
}

/** A rice hill: arching leaves and drooping panicles. */
function rice({ ripe = 0.5, h = 1 } = {}) {
  const parts = [], rnd = random(4);
  for (let i = 0; i < 9; i++) {
    const b = dye(bladeGeometry(h * (0.85 + rnd() * 0.35), 0.03, 0.3 + rnd() * 0.25, 0.22 + rnd() * 0.25, 6), mix(tone.leaf, tone.lime, rnd() * 0.7));
    b.rotateY(i * 0.7 + rnd() * 0.4); parts.push(b);
  }
  const g = kernelGeometry(5, 3), head = mix(tone.lime, tone.gold, ripe);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.62 + 0.5, dir = V(Math.cos(a), 0, Math.sin(a));
    for (let i = 0; i < 8; i++) {
      const t = i / 7, at = dir.clone().multiplyScalar(0.12 + 0.42 * t).add(V(0, h * (1.12 + 0.2 * Math.sin(t * 2.4) - 0.24 * t * t), 0));
      const down = dir.clone().multiplyScalar(0.7).add(V((rnd() - 0.5) * 0.5, 0.5 - 1.5 * t, (rnd() - 0.5) * 0.5));
      parts.push(dye(g.clone().applyMatrix4(new Matrix4().compose(at, facing(down, V(0, 0, 1)), V(0.15, 0.15, 0.15))), head));
    }
  }
  return merge(parts);
}

/** A maize plant with tassel and one ripe cob. */
function maize(h = 2.1) {
  const parts = [dye(stalk(h, 0.05), '#7ba04a')];
  for (let i = 0; i < 9; i++) {
    const b = dye(bladeGeometry(1.15 - Math.abs(i - 4) * 0.08, 0.085, 0.74, 0.62, 9), mix(tone.deep, tone.leaf, 0.35 + i * 0.07));
    b.rotateY((i % 2 ? Math.PI : 0) + (i - 4) * 0.13); b.translate(0, h * (0.12 + i * 0.09), 0); parts.push(b);
  }
  for (let i = 0; i < 6; i++) {
    const t = dye(new ConeGeometry(0.022, 0.46, 4), '#d8b45c'); t.translate(0, 0.23, 0); t.rotateZ((i ? 0.5 : 0) * (i % 2 ? 1 : -1)); t.rotateY(i * 1.1); t.translate(0, h * 0.98, 0); parts.push(t);
  }
  const cob = dye(new SphereGeometry(0.115, 9, 10), '#f1b92c'); cob.scale(1, 2.3, 1); cob.rotateZ(-0.42); cob.translate(0.2, h * 0.52, 0.06); parts.push(cob);
  for (const a of [-0.5, 0.5, 3.1]) { const s = dye(bladeGeometry(0.42, 0.075, 0.42, 0.1, 5), '#9dbb5e'); s.rotateY(a); s.translate(0.11, h * 0.41, 0.05); parts.push(s); }
  return merge(parts);
}

function sunOrb(r = 0.5) {
  return new Mesh(new SphereGeometry(r, 28, 20), new MeshBasicMaterial({ color: tone.sun, toneMapped: false }));
}

function cloud() {
  const parts = [[0, 0, 0, 0.5], [0.52, -0.07, 0.05, 0.38], [-0.52, -0.08, 0, 0.36], [0.18, 0.26, -0.08, 0.36], [-0.24, 0.17, 0.12, 0.34], [0.86, -0.17, 0, 0.23], [-0.84, -0.17, 0.04, 0.22]]
    .map(([x, y, z, r]) => { const g = dye(new SphereGeometry(r, 16, 12), '#ffffff'); g.translate(x, y, z); return g; });
  const m = new Mesh(merge(parts), matte({ color: '#eef2fb', roughness: 1 }));
  m.castShadow = true; m.scale.setScalar(1.1);
  return m;
}

/* ---------- 1. crossing block: spikes of many colors, some under crossing bags ---------- */
function crossingBlock() {
  const S = start({ box: [8.0, 6.2], at: [0, 1.12, 0], elev: 0.3, azim: 0.5 });
  ground(S.world, 6.2, 4.2);
  const rnd = random(8), bodies = [], heads = [], bags = [], folds = [], tags = [], pegs = [], tops = [];
  const cols = 6, rows = 3, H = 1.62;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const n = r * cols + c, x = (c - 2.5) * 0.94 + (r % 2) * 0.2 - 0.1, z = (r - 1) * 1.22, h = H * (0.9 + rnd() * 0.2);
    const color = grains[(n * 5 + 2) % 12];
    bodies.push({ p: [x, 0, z], r: rnd() * 6, s: [1, h / H, 1], c: '#ffffff' });
    const bagged = [1, 4, 8, 12, 15].includes(n);
    tops.push({ x, z, h, bagged, color });
    if (bagged) {
      bags.push({ p: [x, h + 0.52, z], r: 0.3 + rnd() * 0.5, s: 1, c: '#fffdf6' });
      folds.push({ p: [x, h + 1.08, z], r: bags.at(-1).r, s: [0.44, 0.09, 0.05], c: tone.blue });
    } else heads.push({ p: [x, h - 0.03, z], q: facing(V((rnd() - 0.5) * 0.3, 1, (rnd() - 0.5) * 0.2), V(1, 0, 0)), s: 1.02, c: color });
    tags.push({ p: [x + 0.26, 0.27, z + 0.36], r: 0.35, s: [0.24, 0.17, 0.02], c: '#ffffff' });
    pegs.push({ p: [x + 0.26, 0.1, z + 0.35], r: 0.35, s: [0.025, 0.26, 0.02], c: '#a98a63' });
  }
  const wind = S.wind; wind.force.value = 0.012;
  const cube = dye(new BoxGeometry(1, 1, 1), '#ffffff');
  const bag = dye(new CylinderGeometry(0.2, 0.15, 1.12, 4, 6), '#ffffff'); bag.rotateY(Math.PI / 4); bag.scale(1.15, 1, 0.72);
  S.world.add(
    scatter(cerealBody(H, 1), blade({ wind }), bodies),
    scatter(spikeGeometry({ nodes: 10, awn: 0.95, grain: 0.3, around: 8, along: 6 }), matte({ wind }), heads),
    scatter(bag, matte({ wind, roughness: 0.95 }), bags), scatter(cube, matte({ wind }), folds),
    scatter(cube, matte({ roughness: 0.95 }), tags), scatter(cube, matte({ roughness: 1 }), pegs),
  );
  // pollen on its way from open spikes to bagged ones
  const dust = new InstancedMesh(new SphereGeometry(0.036, 6, 5), new MeshBasicMaterial({ color: '#ffc93d', toneMapped: false }), 34);
  dust.frustumCulled = false; S.world.add(dust);
  const pairs = [[6, 1], [14, 8], [9, 15], [5, 4], [7, 12]].map(([a, b]) => [tops[a], tops[b]]);
  S.update = t => {
    for (let i = 0; i < 34; i++) {
      const k = Math.floor(t / 2.6) % pairs.length, [a, b] = pairs[k];
      const u = clamp01(((t % 2.6) / 2.6) * 1.55 - (i / 34) * 0.55), arc = Math.sin(Math.PI * u);
      pv.set(a.x + (b.x - a.x) * u + Math.sin(i * 5.1) * 0.13 * arc, a.h + 0.55 + (b.h - a.h) * u + arc * 0.95 + Math.cos(i * 3.7) * 0.12 * arc, a.z + (b.z - a.z) * u + Math.cos(i * 2.3) * 0.13 * arc);
      sv.setScalar(u > 0 && u < 1 ? 0.5 + arc : 0.0001);
      dust.setMatrixAt(i, m4.compose(pv, q0.identity(), sv));
    }
    dust.instanceMatrix.needsUpdate = true;
  };
  return S;
}

/* ---------- 2. ripe early barley beside Boro rice, with their irrigation water at 1 to 4 ---------- */
function earlyBarley() {
  const S = start({ box: [8.5, 6.9], at: [0.05, 0.95, 0.45], elev: 0.34, azim: 0.42 });
  ground(S.world, 6.6, 4.3);
  const rnd = random(2), stems = [], heads = [], hills = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
    const x = -2.86 + r * 0.34, z = -1.6 + c * 0.36, h = 0.95 + rnd() * 0.12;
    stems.push({ p: [x, 0, z], r: rnd() * 6, s: [0.72, h / 1.4, 0.72], c: '#e9d79a' });
    heads.push({ p: [x, h - 0.03, z], q: facing(V((rnd() - 0.5) * 0.5, 1, (rnd() - 0.5) * 0.5), V(1, 0, 0)), s: 0.62, c: mix(tone.gold, tone.straw, rnd()) });
  }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) hills.push({ p: [0.62 + r * 0.5, 0.05, -1.48 + c * 0.55], r: rnd() * 6, s: 0.82 + rnd() * 0.15, c: '#ffffff' });
  const wind = S.wind; wind.force.value = 0.03;
  const pad = water(3.05, 3.95); pad.position.x = 1.66;
  const dry = dye(cerealBody(1.4, 0.8, '#d9c27a'), '#ffffff');
  S.world.add(pad, scatter(dry, blade({ wind }), stems), scatter(spikeGeometry({ nodes: 7, awn: 0.8, grain: 0.36 }), matte({ wind }), heads), scatter(rice({ ripe: 0.15 }), blade({ wind }), hills));
  // the water each crop needs, as two columns, one unit against four
  const glass = matte({ color: '#5b9df0', roughness: 0.08, transparent: true, opacity: 0.86 });
  const unit = 0.62, tiles = [];
  for (const [x, n] of [[-1.72, 1], [1.72, 4]]) for (let i = 0; i < n; i++) {
    const g = solid(slabGeometry(0.62, 0.62, unit - 0.05, 0.1), '#ffffff', { cast: true }); g.material = glass;
    g.position.set(x, unit * (i + 1), 2.62); S.world.add(g); tiles.push(g);
  }
  for (const x of [-1.72, 1.72]) { const plate = solid(slabGeometry(0.92, 0.92, 0.62, 0.14), '#ffffff', { roughness: 0.95 }); plate.position.set(x, -0.0, 2.62); S.world.add(plate); }
  const sun = sunOrb(0.46); S.world.add(sun);
  S.update = t => {
    tiles.forEach((g, i) => { g.scale.y = 1 + 0.03 * Math.sin(t * 1.6 + i * 0.9); });
    sun.position.set(-1.5 + 0.15 * Math.sin(t * 0.5), 3.15 + 0.1 * Math.sin(t * 0.8), -1.6);
  };
  return S;
}

/* ---------- 3. maize and rice under a sun and a rain cloud that trade places ---------- */
function weatherRisk() {
  const S = start({ box: [8.3, 6.6], at: [0.1, 1.45, 0], elev: 0.27, azim: 0.4 });
  ground(S.world, 6.6, 4.1);
  const rnd = random(6), corn = [], hills = [], wind = S.wind;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) corn.push({ p: [-2.75 + r * 0.78, 0, -1.42 + c * 0.94], r: 0.3 + rnd() * 1.2 + (c % 2) * 1.5, s: 0.86 + rnd() * 0.12, c: '#ffffff' });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) hills.push({ p: [0.66 + r * 0.5, 0.04, -1.42 + c * 0.56], r: rnd() * 6, s: 0.88 + rnd() * 0.14, c: '#ffffff' });
  const pad = water(3.05, 3.75); pad.position.x = 1.66;
  S.world.add(pad, scatter(maize(2.05), blade({ wind }), corn), scatter(rice({ ripe: 0.75 }), blade({ wind }), hills));
  const sun = sunOrb(0.52), rain = cloud(); S.world.add(sun, rain);
  const N = 60, drop = new SphereGeometry(0.03, 6, 5); drop.scale(1, 4.2, 1);
  const drops = new InstancedMesh(drop, new MeshBasicMaterial({ color: '#3d7ce6', toneMapped: false }), N);
  drops.frustumCulled = false; S.world.add(drops);
  S.update = t => {
    const w = t * 0.3, hold = Math.tanh(2.6 * Math.cos(w)) / Math.tanh(2.6);
    sun.position.set(1.65 * hold, 3.55 + 0.35 * (1 - hold * hold), 1.1 * Math.sin(w) - 0.2);
    rain.position.set(-1.65 * hold, 3.4 + 0.12 * Math.sin(t), -1.1 * Math.sin(w) - 0.2);
    const wet = smooth((Math.abs(hold) - 0.55) / 0.35), low = hold > 0 ? 1.6 : 0.5;
    wind.force.value = 0.016 + 0.012 * wet;
    for (let i = 0; i < N; i++) {
      const f = (t * 0.95 + i * 0.618) % 1, a = i * 2.4;
      pv.set(rain.position.x + Math.cos(a) * 0.95 * Math.sqrt(((i * 7) % N) / N), 3.0 - f * (3.0 - low * 0.35), rain.position.z + Math.sin(a) * 0.55 * Math.sqrt(((i * 7) % N) / N));
      sv.setScalar(Math.max(0.0001, wet));
      drops.setMatrixAt(i, m4.compose(pv, q0.identity(), sv));
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  return S;
}

/* ---------- 4. solar panel, pump and flooded Boro rice ---------- */
function solarPump() {
  const S = start({ box: [8.7, 6.5], at: [0.05, 0.95, 0], elev: 0.36, azim: 0.5 });
  ground(S.world, 6.8, 4.4);
  const rnd = random(12), hills = [], wind = S.wind;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) hills.push({ p: [0.42 + r * 0.5, 0.05, -1.55 + c * 0.62], r: rnd() * 6, s: 0.78 + rnd() * 0.15, c: '#ffffff' });
  const pad = water(3.4, 4.05); pad.position.x = 1.56;
  S.world.add(pad, scatter(rice({ ripe: 0.1, h: 0.95 }), blade({ wind }), hills));
  const array = new Group();
  array.add(solid(slabGeometry(2.5, 1.62, 0.09, 0.05), '#dfe5ea', { roughness: 0.5 }));
  const cells = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) cells.push({ p: [-1.01 + i * 0.404, 0.012, -0.57 + j * 0.38], s: [0.37, 0.02, 0.345], c: mix('#1b2f9e', '#2f4fd6', rnd()) });
  array.add(scatter(dye(new BoxGeometry(1, 1, 1), '#ffffff'), matte({ roughness: 0.16 }), cells, { cast: false, receive: true }));
  array.rotation.set(0.52, 0, 0); array.position.set(-1.85, 1.72, -0.45);
  const steel = { roughness: 0.45 };
  const post = solid(new CylinderGeometry(0.07, 0.09, 1.7, 12), tone.steel, steel); post.position.set(-1.85, 0.82, -0.5);
  const box = solid(new BoxGeometry(0.42, 0.52, 0.26), '#f5f6f3', steel); box.position.set(-1.85, 0.72, -0.28);
  const light = solid(new BoxGeometry(0.18, 0.06, 0.02), tone.blue, { cast: false }); light.position.set(-1.85, 0.84, -0.14);
  const run = new CatmullRomCurve3([V(-1.35, -0.05, 1.15), V(-1.35, 0.62, 1.15), V(-1.24, 0.8, 1.13), V(-1.0, 0.86, 1.08), V(-0.42, 0.86, 1.0), V(-0.24, 0.82, 0.98), V(-0.2, 0.7, 0.97)]);
  const pipe = solid(new TubeGeometry(run, 46, 0.105, 12), '#c3cbd0', { roughness: 0.35, side: DoubleSide });
  const cap = solid(new CylinderGeometry(0.24, 0.27, 0.16, 18), '#8c9699', steel); cap.position.set(-1.35, 0.08, 1.15);
  const wire = solid(new TubeGeometry(new CatmullRomCurve3([V(-1.85, 0.5, -0.16), V(-1.8, 0.05, 0.2), V(-1.5, 0.05, 0.8), V(-1.35, 0.2, 1.04)]), 24, 0.022, 6), '#22302a');
  S.world.add(array, post, box, light, pipe, cap, wire);
  const flow = new Mesh(dye(new CylinderGeometry(0.085, 0.12, 1, 14, 6, true), '#ffffff'), matte({ color: '#6fb0ff', roughness: 0.08, transparent: true, opacity: 0.92 }));
  flow.geometry.translate(0, -0.5, 0); flow.position.set(-0.2, 0.7, 0.97);
  const ring = new Mesh(new TorusGeometry(0.2, 0.018, 6, 26), new MeshBasicMaterial({ color: '#dff0ff', transparent: true, toneMapped: false })); ring.rotation.x = Math.PI / 2;
  const sun = sunOrb(0.44); S.world.add(flow, ring, sun);
  S.update = t => {
    const day = 0.5 - 0.5 * Math.cos(t * 0.36), a = Math.PI * (0.22 + 0.56 * (0.5 + 0.5 * Math.sin(t * 0.36 - Math.PI / 2)));
    sun.position.set(-Math.cos(a) * 3.0, 1.55 + Math.sin(a) * 1.95, -1.9);
    const power = 0.35 + 0.65 * Math.sin(a), wob = 1 + 0.05 * Math.sin(t * 17);
    flow.scale.set(power * wob, 0.62, power * wob);
    const f = (t * 1.4) % 1; ring.position.set(-0.2, 0.1, 0.97); ring.scale.setScalar(0.5 + f * 1.5); ring.material.opacity = (1 - f) * power;
    wind.force.value = 0.016 + day * 0.006;
  };
  return S;
}

/* ---------- 5. a Miyawaki forest packed into a city block ---------- */
function miyawaki() {
  const S = start({ box: [8.5, 7.2], at: [0, 1.05, 0], elev: 0.42, azim: 0.62 });
  const plate = solid(slabGeometry(6.4, 5.2, 0.3, 0.24), '#d9ddd8', { roughness: 1 }); S.world.add(plate);
  const plot = solid(slabGeometry(3.7, 2.7, 0.16, 0.16), '#5c4330', { roughness: 1 }); plot.position.set(0.55, 0.09, 0.65); S.world.add(plot);
  const rnd = random(17), walls = [], glass = [], roofs = [];
  const B = [[-2.35, -1.75, 1.15, 1.0, 2.9], [-0.95, -1.9, 1.1, 0.9, 1.9], [0.45, -1.9, 1.25, 0.9, 3.4], [1.9, -1.85, 1.2, 0.95, 2.35], [-2.4, -0.4, 1.0, 1.1, 1.7], [-2.4, 1.05, 1.0, 1.2, 2.3]];
  for (const [x, z, w, d, h] of B) {
    const c = ['#eceae3', '#e3ddd0', '#dfe4e6', '#f3efe6'][Math.floor(rnd() * 4)];
    walls.push({ p: [x, h / 2, z], s: [w, h, d], c });
    roofs.push({ p: [x, h + 0.04, z], s: [w + 0.06, 0.08, d + 0.06], c: '#c4c9c5' });
    if (rnd() > 0.4) roofs.push({ p: [x + w * 0.18, h + 0.2, z - d * 0.1], s: [0.3, 0.28, 0.3], c: '#aeb6b3' });
    const floors = Math.floor(h / 0.42);
    for (let f = 0; f < floors; f++) {
      for (let k = 0; k < 3; k++) glass.push({ p: [x + (k - 1) * w * 0.29, 0.28 + f * 0.42, z + d / 2 + 0.005], s: [w * 0.19, 0.2, 0.02], c: mix('#7f95ab', '#a9bccb', rnd()) });
      for (let k = 0; k < 2; k++) glass.push({ p: [x + w / 2 + 0.005, 0.28 + f * 0.42, z + (k - 0.5) * d * 0.44], s: [0.02, 0.2, d * 0.22], c: mix('#7f95ab', '#a9bccb', rnd()) });
    }
  }
  const cube = dye(new BoxGeometry(1, 1, 1), '#ffffff');
  S.world.add(scatter(cube, matte({ roughness: 0.95 }), walls, { receive: true }), scatter(cube, matte({ roughness: 0.95 }), roofs, { receive: true }), scatter(cube, matte({ roughness: 0.25 }), glass, { cast: false }));
  const lump = new IcosahedronGeometry(1, 2), pos = lump.attributes.position;
  for (let i = 0; i < pos.count; i++) { pv.fromBufferAttribute(pos, i); const n = 1 + 0.13 * Math.sin(pv.x * 6.1 + 1) * Math.sin(pv.y * 5.3) + 0.09 * Math.sin(pv.z * 8.2 + pv.x * 3); pos.setXYZ(i, pv.x * n, pv.y * n, pv.z * n); }
  lump.computeVertexNormals(); dye(lump, '#ffffff');
  const wind = S.wind; wind.force.value = 0.006;
  const trees = [], greens = ['#2f6e3b', '#3f8243', '#57963f', '#6fa647', '#8ab64c', '#2b5f45', '#a3b84f', '#477a35'];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
    const x = -1.05 + i * 0.4 + (rnd() - 0.5) * 0.2, z = -0.42 + j * 0.36 + (rnd() - 0.5) * 0.18;
    const edge = Math.min(i, 8 - i, j, 6 - j), h = 0.55 + rnd() * 0.5 + Math.min(edge, 2) * 0.42;
    trees.push({ x, z, h, r: 0.22 + rnd() * 0.12, tall: 0.75 + rnd() * 0.9, turn: rnd() * 6, c: greens[Math.floor(rnd() * greens.length)], wait: rnd() });
  }
  const crowns = scatter(lump, matte({ wind, roughness: 0.9 }), trees.map(t => ({ p: [t.x, t.h, t.z], c: t.c })), { receive: true });
  const trunks = scatter(dye(stalk(1, 0.035), '#8a6a4c'), matte({ wind }), trees.map(t => ({ p: [t.x, 0, t.z], c: '#ffffff' })));
  crowns.frustumCulled = trunks.frustumCulled = false;
  S.world.add(crowns, trunks);
  let done = false;
  S.update = t => {
    if (done) return;
    trees.forEach((k, i) => {
      const g = smooth((t - k.wait * 1.3) / 1.9) * 0.88 + 0.12;
      q0.setFromAxisAngle(V(0, 1, 0), k.turn);
      crowns.setMatrixAt(i, m4.compose(pv.set(k.x, k.h * g + 0.05, k.z), q0, sv.set(k.r * g, k.r * k.tall * g * 1.25, k.r * g)));
      trunks.setMatrixAt(i, m4.compose(pv.set(k.x, 0, k.z), q0, sv.set(1, k.h * g, 1)));
    });
    crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;
    done = t > 3.4;
  };
  return S;
}

/* ---------- 6. a Bokashi bucket, cut open to show its layers ---------- */
function bokashi() {
  const S = start({ box: [6.6, 5.6], at: [0.1, 1.3, 0], elev: 0.3, azim: 0.34, floor: -0.24 });
  const rnd = random(31), wind = S.wind; wind.force.value = 0.05;
  S.world.add(solid(slabGeometry(5.6, 3.5, 0.24, 0.3), '#e8dcc4', { roughness: 1 }));
  const pail = new Group(); pail.position.set(-0.75, 0, 0); S.world.add(pail);
  const gap = 1.95, from = Math.PI * 0.5 - gap / 2 - 0.02 + Math.PI * -0.39;
  const wall = (r0, r1, h, y, len = Math.PI * 2 - gap) => { const g = new CylinderGeometry(r1, r0, h, 56, 1, true, from + gap, len); g.translate(0, y + h / 2, 0); return dye(g, '#ffffff'); };
  const shell = new Mesh(wall(1.0, 1.18, 2.3, 0.02), matte({ color: '#3f63f2', roughness: 0.42, side: DoubleSide })); shell.castShadow = shell.receiveShadow = true; pail.add(shell);
  const lip = new Mesh(wall(1.23, 1.23, 0.12, 2.24), matte({ color: '#2447d8', roughness: 0.42, side: DoubleSide })); pail.add(lip);
  const L = [['scrap', 0.42], ['bran', 0.13], ['scrap', 0.44], ['bran', 0.13], ['scrap', 0.42], ['bran', 0.13]];
  const bits = [], colors = ['#e2622f', '#f0a52b', '#6fa63a', '#3f8243', '#c83f3a', '#f4e3b4', '#8e4a78', '#f3d24a', '#fff5e2', '#a5652d'];
  let y = 0.08;
  for (const [kind, h] of L) {
    const at = u => 0.97 + (y + h * u) * 0.076;
    const g = dye(new CylinderGeometry(at(1), at(0), h, 48), '#ffffff'); g.translate(0, y + h / 2, 0);
    pail.add(solid(g, kind === 'bran' ? '#d9b777' : '#6f5234', { roughness: 1 }));
    const n = kind === 'bran' ? 150 : 150;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 0.5 - (from + gap / 2) + (rnd() - 0.5) * (gap + 0.2), u = rnd(), r = at(u) + 0.005;
      const s = kind === 'bran' ? [0.075, 0.03, 0.045] : [0.12 + rnd() * 0.13, 0.08 + rnd() * 0.07, 0.09 + rnd() * 0.05];
      bits.push({ p: [Math.cos(a) * r, y + h * (0.1 + 0.8 * u), Math.sin(a) * r], q: new Quaternion().setFromAxisAngle(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 6), s, c: kind === 'bran' ? mix('#e6c789', '#b98d4d', rnd()) : colors[Math.floor(rnd() * colors.length)] });
    }
    y += h;
  }
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.02; bits.push({ p: [Math.cos(a) * r, y + 0.02, Math.sin(a) * r], q: new Quaternion().setFromAxisAngle(V(rnd(), rnd(), rnd()).normalize(), rnd() * 6), s: [0.09, 0.03, 0.05], c: mix('#e6c789', '#b98d4d', rnd()) }); }
  const lump = dye(new IcosahedronGeometry(0.5, 1), '#ffffff');
  pail.add(scatter(lump, matte({ roughness: 0.85 }), bits, { receive: true }));
  const lid = new Group();
  const disc = dye(new CylinderGeometry(1.27, 1.27, 0.13, 56), '#ffffff'); lid.add(solid(disc, '#ffffff', { roughness: 0.5 }));
  const grip = solid(new CylinderGeometry(0.3, 0.36, 0.13, 30), '#3f63f2', { roughness: 0.45 }); grip.position.y = 0.12; lid.add(grip); pail.add(lid);
  const tapAt = Math.PI * 0.5 - (from + gap / 2) + gap / 2 + 0.36, tap = new Group();
  const spout = solid(new CylinderGeometry(0.075, 0.075, 0.42, 14), '#ffffff', { roughness: 0.5 }); spout.rotation.z = Math.PI / 2; spout.position.x = 1.18;
  const down = solid(new CylinderGeometry(0.07, 0.06, 0.2, 14), '#ffffff', { roughness: 0.5 }); down.position.set(1.36, -0.08, 0);
  const knob = solid(new BoxGeometry(0.07, 0.2, 0.2), '#1f2f8f'); knob.position.set(1.2, 0.14, 0);
  tap.add(spout, down, knob); tap.rotation.y = -tapAt; tap.position.y = 0.4; pail.add(tap);
  const drop = new Mesh(new SphereGeometry(0.05, 12, 10), new MeshBasicMaterial({ color: '#b5761f', toneMapped: false })); pail.add(drop);
  const pot = new Group(); pot.position.set(1.72, 0, 0.35); S.world.add(pot);
  pot.add(solid(dye(new CylinderGeometry(0.62, 0.46, 0.82, 34).translate(0, 0.41, 0), '#ffffff'), '#c96f45', { roughness: 0.9 }));
  pot.add(solid(dye(new CylinderGeometry(0.67, 0.67, 0.15, 34).translate(0, 0.86, 0), '#ffffff'), '#d57f53', { roughness: 0.9 }));
  pot.add(solid(dye(new CylinderGeometry(0.57, 0.57, 0.04, 30).translate(0, 0.93, 0), '#ffffff'), '#3f2a1c', { roughness: 1 }));
  const plant = new Mesh(merge([dye(stalk(0.95, 0.032), '#6fa63a'), ...[0.4, 2.5, 4.6, 1.5, 3.6].map((a, i) => { const b = dye(bladeGeometry(0.72 - i * 0.07, 0.16, 0.8, 0.5, 9), mix(tone.leaf, tone.lime, i * 0.15)); b.rotateY(a); b.translate(0, 0.34 + i * 0.14, 0); return b; })]), blade({ wind }));
  plant.position.y = 0.93; plant.castShadow = true; pot.add(plant);
  S.update = t => {
    const up = smooth((Math.sin(t * 0.55) + 0.35) / 0.9);
    lid.position.y = 2.44 + up * 0.72; lid.rotation.z = up * 0.1; lid.rotation.x = up * -0.12;
    const f = (t * 0.55) % 1, a = tapAt;
    drop.position.set(Math.cos(a) * 1.36, 0.26 - 0.24 * Math.pow(clamp01((f - 0.35) / 0.3), 2), Math.sin(a) * 1.36);
    drop.scale.setScalar(f < 0.35 ? 0.3 + 2 * f : f < 0.66 ? 1 : 0.0001);
    plant.scale.setScalar(1 + 0.02 * Math.sin(t));
  };
  return S;
}

export const scenes = { diallel: crossingBlock, earlyBarley, weatherRisk, solarPump, miyawaki, bokashi };
