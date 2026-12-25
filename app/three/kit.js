// Shared building blocks for every 3D scene: colors, plant parts, materials and light.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PlaneGeometry,
  Quaternion,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const tone = {
  husk: '#f3dfae',
  straw: '#ecc983',
  gold: '#e0a63c',
  amber: '#bd7a2c',
  brown: '#7d4a28',
  night: '#3a2236',
  purple: '#6b3559',
  violet: '#93628f',
  slate: '#6e80a8',
  glaucous: '#7fa79a',
  leaf: '#57963f',
  deep: '#2f6e3b',
  lime: '#a6bf4d',
  soil: '#6a4631',
  subsoil: '#8d6243',
  stone: '#b79a78',
  water: '#4b8fe0',
  blue: '#2438f5',
  sky: '#a9b8ff',
  white: '#ffffff',
  concrete: '#d5d9d6',
  steel: '#8e9a9c',
  sun: '#ffb52e',
};

// Barley comes in all of these. The order gives the diallel its smooth color field.
export const grains = [
  tone.husk, tone.straw, tone.gold, tone.amber, tone.brown, tone.night,
  tone.purple, tone.violet, tone.slate, tone.glaucous, tone.leaf, tone.lime,
];

export const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ease = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };

/** Small repeatable random generator, so a scene looks the same on every visit. */
export function random(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint(geometry, shadeOf) {
  const p = geometry.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = shadeOf(p.getX(i), p.getY(i), p.getZ(i));
    if (typeof v === 'number') c.fill(v, i * 3, i * 3 + 3);
    else { c[i * 3] = v.r; c[i * 3 + 1] = v.g; c[i * 3 + 2] = v.b; }
  }
  geometry.setAttribute('color', new BufferAttribute(c, 3));
  return geometry;
}

export function tint(geometry, color) {
  const c = new Color(color);
  return paint(geometry, () => c);
}

/** Multiply a geometry's shading by a color, and drop what merging does not need. */
export function dye(geometry, color) {
  if (!geometry.attributes.color) paint(geometry, () => 1);
  geometry.deleteAttribute('uv');
  const k = new Color(color), c = geometry.attributes.color;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k.r, c.getY(i) * k.g, c.getZ(i) * k.b);
  return geometry;
}

export const merge = parts => mergeGeometries(parts);

/** One barley grain, one unit long, base at y = -0.5, crease on the -z side. */
export function kernelGeometry(around = 14, along = 10) {
  const g = new SphereGeometry(0.5, around, along);
  const p = g.attributes.position;
  const shade = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, p.getY(i) + 0.5));
    const a = Math.atan2(p.getZ(i), p.getX(i));
    let d = Math.abs(a + Math.PI / 2);
    if (d > Math.PI) d = 2 * Math.PI - d;
    const crease = Math.exp(-((d / 0.42) ** 2));
    const body = Math.pow(Math.sin(Math.PI * t), 0.72) * (1.14 - 0.5 * t);
    const r = 0.232 * body * (1 + 0.045 * Math.cos(a * 5)) * (1 - 0.3 * crease);
    p.setXYZ(i, Math.cos(a) * r, t - 0.5, Math.sin(a) * r * 0.84);
    // darker where the grain tucks under its neighbours: at the base, along both flanks and in the crease
    const flank = Math.pow(Math.abs(Math.cos(a)), 4);
    const lit = 0.5 + 0.56 * clamp01(t / 0.42) - 0.12 * clamp01((t - 0.75) / 0.25);
    shade.fill(Math.max(0.3, lit - 0.27 * flank * body - 0.2 * crease), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new BufferAttribute(shade, 3));
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}

/** The long bristle on each grain. One unit long, growing from the origin. */
export function awnGeometry(sides = 3, steps = 4) {
  const g = new CylinderGeometry(0.12, 1, 1, sides, steps, true);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 5 * p.getY(i) * p.getY(i));
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return paint(g, (x, y) => 0.82 + 0.3 * y);
}

/** A grass blade: arches from the origin toward +x. */
export function bladeGeometry(length = 1, width = 0.1, arch = 0.6, droop = 0.5, steps = 9) {
  const pos = [], idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = length * (arch * t + 0.25 * t * t);
    const y = length * (t * (1 - 0.15 * arch) - droop * t * t * t);
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)), 0.8) * (1 - t * 0.35);
    pos.push(x, y, -w, x + w * 0.35, y - w * 0.5, 0, x, y, w);
    if (i < steps) {
      const a = i * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, (x, y) => 0.78 + 0.3 * clamp01(y / length));
}

const UP = new Vector3(0, 1, 0);
const m4 = new Matrix4(), q1 = new Quaternion(), v1 = new Vector3(), v2 = new Vector3();

/** Quaternion that points local +y along `dir` and turns local +z toward `out`. */
export function facing(dir, out, target = new Quaternion()) {
  const y = v1.copy(dir).normalize();
  const z = v2.copy(out).addScaledVector(y, -out.dot(y)).normalize();
  const x = new Vector3().crossVectors(y, z);
  return target.setFromRotationMatrix(m4.makeBasis(x, y, z));
}

/** A whole small barley spike in one light geometry, one unit tall without its awns. */
export function spikeGeometry({ nodes = 6, awn = 0.9, grain = 0.38, twoRow = false, around = 5, along = 3 } = {}) {
  const parts = [];
  const base = kernelGeometry(around, along);
  const bristle = awnGeometry(3, 1);
  for (let i = 0; i < nodes; i++) {
    const t = i / (nodes - 1);
    const side = i % 2 ? 0 : Math.PI;
    for (const k of twoRow ? [0] : [-1, 0, 1]) {
      const a = side + k * 1.02;
      const out = new Vector3(Math.cos(a), 0, Math.sin(a));
      const dir = new Vector3(out.x * 0.42, 1, out.z * 0.42).normalize();
      const s = grain * (0.75 + 0.4 * Math.sin(Math.PI * (t * 0.8 + 0.15)));
      const at = new Vector3(0, t * (1 - grain * 0.6), 0).addScaledVector(out, 0.03).addScaledVector(dir, s * 0.45);
      const q = facing(dir, out);
      parts.push(base.clone().applyMatrix4(new Matrix4().compose(at, q, new Vector3(s, s, s))));
      if (awn) {
        const tip = at.clone().addScaledVector(dir, s * 0.45);
        const lean = new Vector3(dir.x * 0.7, 1.2, dir.z * 0.7).normalize();
        const len = awn * (0.75 + 0.35 * t);
        parts.push(bristle.clone().applyMatrix4(new Matrix4().compose(tip, facing(lean, out), new Vector3(0.0075, len, 0.0075))));
      }
    }
  }
  return mergeGeometries(parts);
}

/** Rounded slab with its top at y = 0. */
export function slabGeometry(w, d, h, r = 0.22) {
  const s = new Shape();
  const x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const bevel = Math.min(0.035, h * 0.3);
  const g = new ExtrudeGeometry(s, {
    depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 6,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h + bevel, 0);
  g.deleteAttribute('uv');
  return g;
}

/** Matte material. With `wind`, anything above the ground sways. */
export function matte({ color = '#ffffff', roughness = 0.72, wind = null, side, flat = false, ...rest } = {}) {
  const m = new MeshStandardMaterial({ color, roughness, metalness: 0, vertexColors: true, flatShading: flat, ...(side === undefined ? {} : { side }), ...rest });
  if (wind) {
    m.onBeforeCompile = shader => {
      shader.uniforms.uTime = wind.time;
      shader.uniforms.uWind = wind.force;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
        .replace('#include <project_vertex>', `
          vec4 mvPosition = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
          #endif
          float hh = max(mvPosition.y, 0.0);
          float ph = uTime * 1.7 + mvPosition.x * 0.9 + mvPosition.z * 0.7;
          mvPosition.x += (sin(ph) + 0.35 * sin(ph * 2.3 + 1.0)) * uWind * hh * hh;
          mvPosition.z += 0.4 * cos(ph * 0.8) * uWind * hh * hh;
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;
        `);
    };
    m.customProgramCacheKey = () => 'wind';
  }
  return m;
}

export const blade = opts => matte({ side: DoubleSide, roughness: 0.65, ...opts });

/** Instanced mesh from a plain list of { p, q | r, s, c }. */
export function scatter(geometry, material, items, { cast = true, receive = false } = {}) {
  const mesh = new InstancedMesh(geometry, material, items.length);
  const c = new Color();
  items.forEach((it, i) => {
    if (it.q) q1.copy(it.q);
    else if (it.r) q1.setFromAxisAngle(UP, it.r);
    else q1.identity();
    const s = Array.isArray(it.s) ? it.s : [it.s ?? 1, it.s ?? 1, it.s ?? 1];
    mesh.setMatrixAt(i, m4.compose(v1.set(...it.p), q1, v2.set(...s)));
    mesh.setColorAt(i, c.set(it.c ?? '#ffffff'));
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function solid(geometry, color, { cast = true, receive = true, ...opts } = {}) {
  if (!geometry.attributes.color) paint(geometry, () => 1);
  const mesh = new Mesh(geometry, matte({ color, ...opts }));
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/** Warm sun from the upper left, cool sky fill from behind. */
export function addLight(scene, { reach = 5, map = 1024 } = {}) {
  const sky = new HemisphereLight('#ffffff', '#d8c3a0', 1.5);
  const sun = new DirectionalLight('#fff1d6', 2.9);
  sun.position.set(-3.6, 7, 4.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(map, map);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 22 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  const back = new DirectionalLight('#bccaff', 0.9);
  back.position.set(4, 3.5, -5);
  scene.add(sky, sun, sun.target, back);
  return { sky, sun, back };
}

/** Invisible floor that only shows the soft shadow of what stands on it. */
export function groundShadow(size, y, opacity = 0.16) {
  const g = new PlaneGeometry(size, size);
  g.rotateX(-Math.PI / 2);
  const mesh = new Mesh(g, new ShadowMaterial({ opacity, color: '#1b2a1f' }));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

export function createRenderer(canvas, { antialias = true } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

export function disposeTree(root) {
  root.traverse(o => {
    o.geometry?.dispose?.();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach(m => { m.map?.dispose?.(); m.dispose(); });
    o.dispose?.();
  });
}

export { paint };
