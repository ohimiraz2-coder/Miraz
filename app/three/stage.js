// The hero scene. One handful of 216 barley grains takes four shapes:
// spikes on the plant, a DNA helix, a diallel crossing table and a trial field.
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three';
import {
  addLight, awnGeometry, blade, bladeGeometry, clamp01, createRenderer, disposeTree, ease, facing, grains,
  groundShadow, kernelGeometry, matte, paint, random, scatter, slabGeometry, smooth, solid, spikeGeometry, tone,
} from './kit.js';

export const N = 216;
export const ORDER = ['plant', 'gene', 'cross', 'field'];
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);

function blank() {
  return { p: [], q: [], s: [], c: [], aq: [], a: [] };
}

/* ---------- the four arrangements ---------- */

const SPIKES = [
  { base: V(0.12, -0.75, 0.35), lean: V(0.02, 1, 0), bend: V(0.32, -0.1, 0.05), length: 2.75, size: 0.66, turn: 0.35, awn: 2.35, from: tone.gold, to: tone.straw },
  { base: V(-1.02, -0.62, -0.5), lean: V(-0.2, 1, 0), bend: V(-0.4, -0.12, 0), length: 2.25, size: 0.56, turn: 1.15, awn: 2.0, from: '#6f9f41', to: '#b9cb62' },
  { base: V(1.16, -0.88, -0.45), lean: V(0.23, 1, -0.02), bend: V(0.46, -0.14, 0), length: 2.2, size: 0.55, turn: 0.1, awn: 1.95, from: '#6b3a60', to: '#b07a9c' },
];

function plant() {
  const out = blank(), rnd = random(7);
  for (const k of SPIKES) {
    const nodes = 24, dir = k.lean.clone().normalize();
    for (let i = 0; i < nodes; i++) {
      const t = i / (nodes - 1);
      const axis = k.base.clone().addScaledVector(dir, k.length * t).addScaledVector(k.bend, t * t);
      const tangent = dir.clone().multiplyScalar(k.length).addScaledVector(k.bend, 2 * t).normalize();
      const right = V(0, 0, 1).cross(tangent).normalize();
      const front = tangent.clone().cross(right).normalize();
      for (let j = -1; j <= 1; j++) {
        const a = (i % 2 ? 0 : Math.PI) + j * 1.03 + k.turn;
        const side = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a));
        const tilt = 0.4 + 0.06 * Math.abs(j) - 0.12 * t;
        const kd = tangent.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt));
        const size = k.size * (0.7 + 0.42 * Math.sin(Math.PI * (t * 0.8 + 0.13))) * (j ? 0.94 : 1.02);
        const at = axis.clone().addScaledVector(side, 0.075).addScaledVector(kd, size * 0.42);
        out.p.push(at);
        out.q.push(facing(kd, side));
        out.s.push(V(size * 1.06, size, size * 1.06));
        out.c.push(mix(k.from, k.to, clamp01(0.15 + 0.7 * t + (rnd() - 0.5) * 0.45)));
        const ad = tangent.clone().multiplyScalar(1.15).addScaledVector(kd, 0.62)
          .add(V((rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.12)).normalize();
        out.aq.push(facing(ad, side));
        out.a.push(k.awn * (0.86 + 0.2 * rnd()));
      }
    }
  }
  return out;
}

const HELIX = { rise: 0.176, radius: 1.06, twist: (Math.PI * 2) / 10, groove: 2.44 };
function strand(bp, second) {
  const a = bp * HELIX.twist + (second ? HELIX.groove : 0);
  return V(Math.cos(a) * HELIX.radius, (bp - 17.5) * HELIX.rise, Math.sin(a) * HELIX.radius);
}

function gene() {
  const out = blank(), rnd = random(3);
  const pairs = [[tone.blue, tone.sky], [tone.purple, tone.straw], [tone.sky, tone.blue], [tone.straw, tone.purple]];
  const add = (p, q, s, c) => { out.p.push(p); out.q.push(q); out.s.push(s); out.c.push(new Color(c)); out.aq.push(q.clone()); out.a.push(0); };
  for (const second of [false, true]) {
    for (let i = 0; i < 72; i++) {
      const bp = i / 2;
      const at = strand(bp, second);
      const along = strand(bp + 0.1, second).sub(strand(bp - 0.1, second)).normalize();
      const out1 = V(at.x, 0, at.z).normalize();
      add(at, facing(along, out1), V(0.62, 0.5, 0.62), mix(second ? tone.leaf : tone.gold, second ? tone.lime : tone.straw, rnd() * 0.5));
    }
  }
  for (let i = 0; i < 36; i++) {
    const A = strand(i, false), B = strand(i, true);
    const d = B.clone().sub(A), half = d.length() / 2;
    const pair = pairs[Math.floor(rnd() * 4)];
    add(A.clone().addScaledVector(d, 0.26), facing(d, V(0, 1, 0)), V(0.5, half * 0.92, 0.5), pair[0]);
    add(B.clone().addScaledVector(d, -0.26), facing(d.clone().negate(), V(0, 1, 0)), V(0.5, half * 0.92, 0.5), pair[1]);
  }
  return out;
}

const CELL = 0.43, SIDE = 12;
const cellAt = i => (i - (SIDE - 1) / 2) * CELL + 0.27;

function cross() {
  const out = blank(), rnd = random(11);
  const lay = (x, z, turn) => {
    const dir = V(Math.cos(turn), 0.06, Math.sin(turn));
    return facing(dir, V(0, 1, 0));
  };
  const add = (p, q, s, c) => { out.p.push(p); out.q.push(q); out.s.push(s); out.c.push(c); out.aq.push(q.clone()); out.a.push(0); };
  for (let i = 0; i < SIDE; i++) {
    for (let j = 0; j < SIDE; j++) {
      const self = i === j;
      const s = self ? 0.35 : 0.39;
      add(V(cellAt(j), 0.075, cellAt(i)), lay(0, 0, -0.62 + (rnd() - 0.5) * 0.3), V(s * 1.08, s, s * 1.08), mix(grains[i], grains[j], 0.5));
    }
  }
  const lead = -(SIDE / 2) * CELL - 0.2;
  for (const row of [true, false]) {
    for (let i = 0; i < SIDE; i++) {
      for (let k = 0; k < 3; k++) {
        const off = [[-0.12, -0.07], [-0.12, 0.07], [0.09, 0]][k];
        const x = row ? lead + off[0] : cellAt(i) + off[1];
        const z = row ? cellAt(i) + off[1] : lead + off[0];
        add(V(x, 0.075, z), lay(0, 0, (row ? 0 : Math.PI / 2) + (k - 1) * 0.12), V(0.34, 0.31, 0.34), new Color(grains[i]));
      }
    }
  }
  return out;
}

const ROWS = 12, HILLS = 18;
const plantAt = i => {
  const row = i % ROWS, hill = Math.floor(i / ROWS);
  return { row, hill, x: (row - (ROWS - 1) / 2) * 0.47, z: (hill - (HILLS - 1) / 2) * 0.262 };
};
// neighbouring rows are different lines, the way a breeding nursery is laid out
const LINES = [2, 11, 1, 6, 10, 3, 9, 2, 7, 11, 4, 1];
const TALL = [1.3, 1.1, 1.42, 1.2, 1.02, 1.36, 1.16, 1.28, 1.46, 1.08, 1.24, 1.38];

function field() {
  const out = blank(), rnd = random(5);
  for (let i = 0; i < N; i++) {
    const { row, x, z } = plantAt(i);
    const h = TALL[row] * (0.94 + 0.12 * rnd());
    const lean = V((rnd() - 0.5) * 0.12, 1, (rnd() - 0.5) * 0.12).normalize();
    const q = facing(lean, V(Math.cos(i), 0, Math.sin(i)));
    out.p.push(V(x + (rnd() - 0.5) * 0.05, h + 0.16, z + (rnd() - 0.5) * 0.05));
    out.q.push(q);
    out.s.push(V(0.42, 0.4, 0.42));
    out.c.push(mix(grains[LINES[row]], tone.straw, 0.12 + rnd() * 0.16));
    out.aq.push(q.clone());
    out.a.push(0);
  }
  return out;
}

/* ---------- what surrounds the grains in each arrangement ---------- */

function plantExtras(wind) {
  const g = new Group();
  const stem = blade({ color: '#ffffff', wind });
  const leafMat = blade({ color: '#ffffff', wind });
  const colors = [[tone.gold, '#b9ad5a'], ['#6b9440', '#7da348'], ['#7d8b52', '#6e8a52']];
  SPIKES.forEach((k, n) => {
    const dir = k.lean.clone().normalize();
    const low = k.base.clone().addScaledVector(dir, -4.2).add(V(-k.lean.x * 1.6, 0, 0));
    const mid = k.base.clone().addScaledVector(dir, -2);
    const pts = [low, mid, k.base.clone(), k.base.clone().addScaledVector(dir, k.length * 0.5).addScaledVector(k.bend, 0.25),
      k.base.clone().addScaledVector(dir, k.length * 0.97).addScaledVector(k.bend, 0.94)];
    const tube = new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.05 * (k.size / 0.6), 7);
    const a = new Color(colors[n][1]), b = new Color(colors[n][0]);
    paint(tube, (x, y) => a.clone().lerp(b, clamp01((y + 3) / 3)));
    const m = new Mesh(tube, stem); m.castShadow = true; g.add(m);
    const blades = n === 0 ? [[-1.75, 2.5, 2.3], [-2.75, 0.4, 2.5]] : [[-1.7, n === 1 ? 2.9 : 0.2, 1.9]];
    blades.forEach(([y, turn, len]) => {
      const leaf = new Mesh(bladeGeometry(len, 0.13, 0.62, 0.62, 14), leafMat.clone());
      leaf.material.onBeforeCompile = leafMat.onBeforeCompile;
      leaf.material.color.set(colors[n][1]);
      leaf.position.copy(k.base).addScaledVector(dir, y);
      leaf.rotation.y = turn; leaf.castShadow = true;
      g.add(leaf);
    });
  });
  return g;
}

function geneExtras() {
  const g = new Group();
  for (const second of [false, true]) {
    const pts = [];
    for (let i = 0; i <= 71; i++) pts.push(strand(i / 2, second));
    const m = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 260, 0.075, 7), matte({ color: second ? '#4c8638' : '#c78f2e' }));
    paint(m.geometry, () => 1);
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

function sign(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = '#17352a'; x.lineWidth = 12; x.lineCap = 'round';
  draw(x);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(0.42, 0.42), new MeshBasicMaterial({ map: t, transparent: true }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

function crossExtras() {
  const g = new Group();
  const size = SIDE * CELL + 1.25;
  const tray = solid(slabGeometry(size, size, 0.2, 0.3), '#fbfaf6', { roughness: 0.9 });
  g.add(tray);
  const lines = [];
  for (let i = 0; i <= SIDE; i++) {
    const at = (i - SIDE / 2) * CELL + 0.27;
    lines.push({ p: [at, 0.004, 0.27], s: [0.012, 0.01, SIDE * CELL], c: '#c9cec6' });
    lines.push({ p: [0.27, 0.004, at], s: [SIDE * CELL, 0.01, 0.012], c: '#c9cec6' });
  }
  const bar = new CylinderGeometry(0.5, 0.5, 1, 4); bar.rotateY(Math.PI / 4); bar.scale(Math.SQRT2, 1, Math.SQRT2);
  paint(bar, () => 1);
  g.add(scatter(bar, matte({ roughness: 1 }), lines, { cast: false }));
  const corner = -(SIDE / 2) * CELL - 0.2;
  const female = sign(x => { x.beginPath(); x.arc(64, 44, 25, 0, 7); x.moveTo(64, 70); x.lineTo(64, 116); x.moveTo(44, 94); x.lineTo(84, 94); x.stroke(); });
  const male = sign(x => { x.beginPath(); x.arc(50, 78, 25, 0, 7); x.moveTo(68, 60); x.lineTo(104, 24); x.moveTo(76, 22); x.lineTo(106, 22); x.lineTo(106, 52); x.stroke(); });
  female.position.set(corner - 0.09, 0.012, corner + 0.21);
  male.position.set(corner + 0.21, 0.012, corner - 0.09);
  g.add(female, male);
  return g;
}

function fieldExtras(wind) {
  const g = new Group(), rnd = random(5), rl = random(21);
  const soil = new Group();
  const top = solid(slabGeometry(6.3, 5.5, 0.26, 0.3), tone.soil, { roughness: 1 });
  const sub = solid(slabGeometry(6.3, 5.5, 0.42, 0.3), tone.subsoil, { roughness: 1 }); sub.position.y = -0.25;
  soil.add(top, sub);
  const ridge = new CylinderGeometry(0.13, 0.17, 5.05, 6, 1); ridge.rotateX(Math.PI / 2); paint(ridge, () => 1);
  soil.add(scatter(ridge, matte({ roughness: 1 }), Array.from({ length: ROWS }, (_, r) => ({ p: [plantAt(r).x, -0.09, 0], s: [1, 0.9, 1], c: '#7a5138' })), { cast: false, receive: true }));
  g.add(soil);

  const stems = [], leaves = [], tops = [];
  for (let i = 0; i < N; i++) {
    const { row, x, z } = plantAt(i);
    const h = TALL[row] * (0.94 + 0.12 * rnd());
    const lean = V((rnd() - 0.5) * 0.12, 1, (rnd() - 0.5) * 0.12).normalize();
    rnd();
    const jx = (rnd() - 0.5) * 0.05, jz = (rnd() - 0.5) * 0.05;
    const green = mix(tone.leaf, tone.lime, rl() * 0.5);
    stems.push({ p: [x + jx, 0, z + jz], s: [1, h, 1], c: green });
    for (let k = 0; k < 2; k++) leaves.push({ p: [x + jx, h * (0.16 + 0.3 * k), z + jz], r: rl() * 6.28, s: 0.62 + rl() * 0.25, c: green });
    tops.push({ p: [x + jx, h - 0.02, z + jz], q: facing(lean, V(Math.cos(i), 0, Math.sin(i))), s: 0.62, c: mix(grains[LINES[row]], tone.straw, 0.12 + rl() * 0.16) });
  }
  const stem = new CylinderGeometry(0.012, 0.017, 1, 5, 3, true); stem.translate(0, 0.5, 0); paint(stem, () => 1);
  const plants = new Group();
  plants.add(scatter(stem, matte({ wind }), stems), scatter(bladeGeometry(0.75, 0.035, 0.7, 0.75, 5), blade({ wind }), leaves));
  const heads = scatter(spikeGeometry({ nodes: 6, awn: 0.66, grain: 0.4 }), matte({ wind, flat: false }), tops);
  const tags = Array.from({ length: ROWS }, (_, r) => ({ p: [plantAt(r).x, 0.17, 2.58], s: [0.17, 0.2, 0.02], c: '#ffffff' }));
  const box = new CylinderGeometry(0.5, 0.5, 1, 4); box.rotateY(Math.PI / 4); box.scale(Math.SQRT2, 1, Math.SQRT2); paint(box, () => 1);
  const labels = scatter(box, matte({ roughness: 0.9 }), tags);
  const pegs = scatter(box, matte({ roughness: 0.9 }), tags.map(t => ({ ...t, p: [t.p[0], 0.02, 2.575], s: [0.02, 0.24, 0.02], c: '#a98a63' })));
  g.add(plants, heads, labels, pegs);
  g.userData = { soil, plants, heads, labels, pegs };
  return g;
}

/* ---------- camera framing per arrangement ---------- */

const VIEW = {
  plant: { box: [6.9, 6.5], at: V(0.05, 1.5, 0), elev: 0.05, azim: 0.0, fov: 24 },
  gene: { box: [3.4, 6.9], at: V(0, 0, 0), elev: 0.06, azim: 0.0, fov: 24 },
  cross: { box: [9.3, 6.9], at: V(0, -0.1, 0), elev: 0.86, azim: 0.62, fov: 24 },
  field: { box: [8.6, 5.9], at: V(0, 0.4, 0), elev: 0.42, azim: 0.56, fov: 24 },
};

export function createStage(canvas, { still = false, start = 'plant', onFrame } = {}) {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.5, 80);
  const wind = { time: { value: 0 }, force: { value: 0 } };
  const world = new Group();
  scene.add(world);
  addLight(scene, { reach: 4.6 });
  const floor = groundShadow(26, -0.72, 0.15);
  scene.add(floor);

  const states = { plant: plant(), gene: gene(), cross: cross(), field: field() };
  const kernels = new InstancedMesh(kernelGeometry(14, 10), matte({ roughness: 0.55, wind }), N);
  const awns = new InstancedMesh(awnGeometry(3), matte({ roughness: 0.6, wind }), N);
  kernels.castShadow = awns.castShadow = true;
  kernels.receiveShadow = true;
  kernels.frustumCulled = awns.frustumCulled = false;
  const white = new Color('#ffffff');
  for (let i = 0; i < N; i++) { kernels.setColorAt(i, white); awns.setColorAt(i, white); }
  world.add(kernels, awns);

  const extras = { plant: plantExtras(wind), gene: geneExtras(), cross: crossExtras(), field: fieldExtras(wind) };
  Object.values(extras).forEach(e => world.add(e));

  const live = Array.from({ length: N }, () => ({ p: V(), q: new Quaternion(), s: V(), c: new Color(), aq: new Quaternion(), a: 0 }));
  const from = Array.from({ length: N }, () => ({ p: V(), q: new Quaternion(), s: V(), c: new Color(), aq: new Quaternion(), a: 0 }));
  const delay = new Float32Array(N), swirl = [];
  const rnd = random(9);
  for (let i = 0; i < N; i++) { delay[i] = rnd(); swirl.push(V(rnd() - 0.5, rnd() * 0.6, rnd() - 0.5)); }

  let name = start, clock = 0, T = 10, yaw = 0, spin = 0, push = 0, dirty = true;
  const weight = { plant: 0, gene: 0, cross: 0, field: 0 }; weight[start] = 1;
  const cam = { at: VIEW[start].at.clone(), elev: VIEW[start].elev, azim: VIEW[start].azim, dist: 20 };
  const camFrom = { at: V(), elev: 0, azim: 0, dist: 0 };
  let aspect = 1;

  const distFor = v => {
    const f = Math.tan((v.fov * Math.PI) / 360);
    return Math.max(v.box[1] / 2 / f, v.box[0] / 2 / f / aspect);
  };
  const copy = (a, s, i) => { a.p.copy(s.p[i]); a.q.copy(s.q[i]); a.s.copy(s.s[i]); a.c.copy(s.c[i]); a.aq.copy(s.aq[i]); a.a = s.a[i]; };
  live.forEach((k, i) => copy(k, states[start], i));

  const DUR = 1.25, SPREAD = 0.75, TOTAL = DUR + SPREAD;
  const hops = [];
  let nextHop = 1;

  function pose(dt) {
    const s = states[name];
    if (T < TOTAL + 0.05) {
      for (let i = 0; i < N; i++) {
        const k = live[i], f = from[i];
        const e = ease(clamp01((T - delay[i] * SPREAD) / DUR));
        const arc = Math.sin(Math.PI * e);
        k.p.lerpVectors(f.p, s.p[i], e).addScaledVector(swirl[i], arc * 1.7);
        k.q.slerpQuaternions(f.q, s.q[i], e);
        k.s.lerpVectors(f.s, s.s[i], e);
        k.c.lerpColors(f.c, s.c[i], e);
        k.aq.slerpQuaternions(f.aq, s.aq[i], e);
        k.a = s.a[i] > 0 ? s.a[i] * smooth((T - TOTAL * 0.62) / 0.8) : f.a * (1 - smooth(T / 0.35));
      }
      dirty = true;
    } else if (T < TOTAL + 1) {
      for (let i = 0; i < N; i++) { copy(live[i], s, i); if (s.a[i]) live[i].a = s.a[i] * smooth((T - TOTAL * 0.62) / 0.8); }
      dirty = true;
    }
    if (name === 'cross' && T > TOTAL + 0.4 && !still) {
      nextHop -= dt;
      if (nextHop <= 0) {
        const i = Math.floor(rnd() * SIDE); let j = Math.floor(rnd() * SIDE); if (j === i) j = (j + 5) % SIDE;
        hops.push({ t: 0, i, j }); nextHop = 0.95;
      }
    }
    if (hops.length) dirty = true;
  }

  const m4 = new Matrix4(), tip = V(), as = V();
  function write() {
    const lift = new Map();
    for (const h of hops) {
      const parents = Math.sin(Math.PI * clamp01(h.t / 0.55)) * 0.34;
      const child = Math.sin(Math.PI * clamp01((h.t - 0.4) / 0.7));
      for (let k = 0; k < 3; k++) { lift.set(144 + h.i * 3 + k, parents); lift.set(144 + 36 + h.j * 3 + k, parents); }
      lift.set(h.i * SIDE + h.j, child * 0.46);
    }
    for (let i = 0; i < N; i++) {
      const k = live[i], up = lift.get(i) ?? 0;
      tip.copy(k.p); tip.y += up;
      as.copy(k.s); if (up && i < 144) as.multiplyScalar(1 + up * 0.8);
      kernels.setMatrixAt(i, m4.compose(tip, k.q, as));
      kernels.setColorAt(i, k.c);
      const w = k.a > 0.02 ? 0.0105 : 0;
      tip.set(0, 0.46, 0).multiply(k.s).applyQuaternion(k.q).add(k.p);
      awns.setMatrixAt(i, m4.compose(tip, k.aq, as.set(w, Math.max(k.a, 1e-4), w)));
      awns.setColorAt(i, k.c);
    }
    kernels.instanceMatrix.needsUpdate = awns.instanceMatrix.needsUpdate = true;
    kernels.instanceColor.needsUpdate = awns.instanceColor.needsUpdate = true;
    awns.visible = live[0].a > 0.02;
  }

  function dress(dt) {
    for (const k of ORDER) {
      const goal = k === name ? 1 : 0;
      const speed = goal ? { plant: 0.95, gene: 0.8, cross: 1.25, field: 0.62 }[k] : 2.6;
      weight[k] = still ? goal : clamp01(weight[k] + Math.sign(goal - weight[k]) * dt * speed);
    }
    const w = weight;
    const P = smooth(w.plant), G = smooth(w.gene), X = smooth(w.cross), F = smooth(w.field);
    extras.plant.visible = P > 0.001;
    extras.plant.position.y = -5.5 * (1 - P);
    extras.gene.visible = G > 0.35;
    extras.gene.children.forEach(t => t.geometry.setDrawRange(0, Math.floor(t.geometry.index.count * smooth((G - 0.35) / 0.65) / 42) * 42));
    extras.cross.visible = X > 0.001;
    extras.cross.scale.setScalar(Math.max(0.001, 0.72 + 0.28 * X));
    extras.cross.position.y = -4.2 * (1 - X);
    extras.field.visible = F > 0.001;
    const f = extras.field.userData;
    f.soil.scale.setScalar(Math.max(0.001, 0.7 + 0.3 * smooth(F * 1.6))); f.soil.position.y = -0.4 * (1 - smooth(F * 1.6));
    f.plants.scale.y = Math.max(0.001, smooth((F - 0.15) / 0.7));
    f.heads.visible = f.labels.visible = f.pegs.visible = F > 0.62;
    const grow = smooth((F - 0.62) / 0.38);
    f.heads.position.y = -0.55 * (1 - grow);
    f.labels.scale.y = f.pegs.scale.y = Math.max(0.001, grow);
    wind.force.value = 0.034 * F * grow + 0.0035 * P;
    floor.material.opacity = 0.15 * Math.max(X, F);
    floor.position.y = -0.21 - 0.47 * F;
    floor.visible = floor.material.opacity > 0.004;
  }

  function look() {
    const v = VIEW[name], d = distFor(v), e = ease(clamp01(T / 1.7));
    if (T < 1.75) {
      cam.at.lerpVectors(camFrom.at, v.at, e);
      cam.elev = camFrom.elev + (v.elev - camFrom.elev) * e;
      cam.azim = camFrom.azim + (v.azim - camFrom.azim) * e;
      cam.dist = camFrom.dist + (d - camFrom.dist) * e;
    } else { cam.at.copy(v.at); cam.elev = v.elev; cam.azim = v.azim; cam.dist = d; }
    const c = Math.cos(cam.elev);
    camera.position.set(cam.at.x + Math.sin(cam.azim) * c * cam.dist, cam.at.y + Math.sin(cam.elev) * cam.dist, cam.at.z + Math.cos(cam.azim) * c * cam.dist);
    camera.lookAt(cam.at);
  }

  function frame(dt) {
    dt = Math.max(0, Math.min(dt, 0.05));
    clock += dt; T += dt;
    wind.time.value = clock;
    for (const h of hops) h.t += dt;
    while (hops.length && hops[0].t > 1.3) { hops.shift(); dirty = true; }
    pose(dt); dress(dt);
    const idle = still ? 0 : { plant: 0.3 * Math.sin(clock * 0.45), gene: null, cross: 0.1 * Math.sin(clock * 0.4), field: 0.12 * Math.sin(clock * 0.35) }[name];
    push *= Math.pow(0.04, dt);
    if (idle === null) spin = 0.42 * smooth(T / 1.2);
    else {
      const near = Math.round((yaw - idle) / (Math.PI * 2)) * Math.PI * 2 + idle;
      spin += ((near - yaw) * 5 - spin * 4) * dt;
    }
    yaw += (spin + push) * dt;
    if (still) yaw = { plant: 0.12, gene: 0.5, cross: 0, field: 0 }[name];
    world.rotation.y = yaw;
    world.rotation.z = name === 'gene' ? -0.16 * smooth(T / 1.4) : world.rotation.z * Math.pow(0.02, dt);
    if (still && name === 'gene') world.rotation.z = -0.16;
    if (dirty) { write(); dirty = hops.length > 0; }
    look();
    renderer.render(scene, camera);
    onFrame?.();
  }

  return {
    get state() { return name; },
    go(next) {
      if (!states[next] || next === name) return;
      for (let i = 0; i < N; i++) {
        const a = from[i], b = live[i];
        a.p.copy(b.p); a.q.copy(b.q); a.s.copy(b.s); a.c.copy(b.c); a.aq.copy(b.aq); a.a = b.a;
      }
      camFrom.at.copy(cam.at); camFrom.elev = cam.elev; camFrom.azim = cam.azim; camFrom.dist = cam.dist;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      name = next; hops.length = 0; nextHop = 0.6; dirty = true;
      T = still ? 100 : 0;
      if (still) { live.forEach((k, i) => copy(k, states[next], i)); }
    },
    turn(dx) { push = Math.max(-7, Math.min(7, push + dx)); },
    resize(w, h, dpr = 1) {
      aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    },
    frame,
    dispose() { disposeTree(scene); renderer.dispose(); },
  };
}
