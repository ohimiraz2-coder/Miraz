// Living pictures. A photo and a map of its depth become a small 3D scene: the camera
// moves inside the photo and the wind moves the plants. Plain WebGL 2, without a library.
//
// The map holds four grey panels: how near a point is, how far the wind may bend it,
// how loose it is (awns, bags, paper), and its own moment, so plants do not move as one.

const FINE = [96, 170], LIGHT = [54, 96], MOTES = 110; // the maps are soft, so few points are enough

const GUST = `
float gust(vec2 p, float t) {
  float a = p.x * 1.4 + p.y * .5;
  return .5 + .28 * sin(a * 1.7 - t * 1.05 + .9 * sin(p.y * .7 - t * .31)) + .22 * sin(a * 3.1 - t * 1.73 + p.x * 1.3);
}`;

const scene = [`#version 300 es
precision highp float;
layout(location = 0) in vec2 at;
uniform sampler2D map;
uniform vec4 frame, lens, wind;
uniform vec3 eye;
out vec2 uv;
out vec3 spot;
out vec4 info;
${GUST}
float panel(float x, float y) { return textureLod(map, (clamp(at, .004, .996) + vec2(x, y)) * .5, 0.).r; }
void main() {
  float d = panel(0., 0.), sway = panel(1., 0.), loose = panel(0., 1.), own = panel(1., 1.) * 3.1416, t = wind.w;
  float z = 1. / mix(1. / lens.y, 1. / lens.x, d);
  vec2 q = vec2((at.x - .5) * lens.w, .5 - at.y);
  q += (step(.9999, at) - step(at, vec2(.0001))) * vec2(.12, -.12); // the outer edge reaches further than the photo
  vec3 p = vec3(q * z, z);
  spot = p;
  float g = gust(p.xz, t);
  float bend = sway * wind.x * (wind.z * (g - .5) + (.3 + .7 * g) * (.6 * sin(t * 1.55 + own) + .3 * sin(t * 2.7 + own * 1.9)));
  float beat = loose * wind.y * (.25 + .75 * g);
  p.x += bend + beat * sin(t * 8.3 + own * 3. + q.y * 22.);
  p.y += beat * .6 * cos(t * 6.9 + own * 2. + q.x * 19.) - abs(bend) * .2;
  vec3 c = p - vec3(eye.xy + frame.xy * eye.z, eye.z);
  c.xy += eye.xy * c.z / lens.z;
  uv = at;
  info = vec4(g, sway, d, c.z);
  gl_Position = vec4((c.xy - frame.xy * c.z) / frame.zw, ((c.z - .08) / (lens.y * 1.4) * 2. - 1.) * c.z, c.z);
}`, `#version 300 es
//CUT
precision highp float;
uniform sampler2D photo;
uniform vec4 lens, wind, sun;
uniform vec2 look;
uniform vec3 glow, eye;
uniform vec2 texel;
uniform float glint;
in vec2 uv;
in vec3 spot;
in vec4 info;
out vec4 color;
vec4 see(float r) {
  if (r < .7) return texture(photo, uv);
  float l = log2(r) - .3;
  vec2 k = r * .75 * texel, m = vec2(-k.x, k.y);
  return .24 * textureLod(photo, uv, l) + .19 * (textureLod(photo, uv + k, l) + textureLod(photo, uv - k, l) + textureLod(photo, uv + m, l) + textureLod(photo, uv - m, l));
}
void main() {
  float t = wind.w, z = info.w;
  vec4 s = see(look.x); // premultiplied: a cut out has soft edges
#ifdef CUT
  if (s.a < .004) discard; // only where something was cut out, because it slows phones down
#endif
  vec3 c = s.rgb;
  float light = dot(c, vec3(.3, .59, .11)) / s.a;
  // cloud shadows drift over the ground, and awns catch the light when a gust bends them
  if (look.y > 0.) {
    vec2 w = spot.xz * .8 - vec2(t * .16, t * .05);
    float cloud = .5 + .25 * sin(w.x * 1.7 + 1.3 * sin(w.y * 1.1)) + .25 * sin(w.y * 2.3 + w.x * .9 + 1.7);
    c *= 1. + look.y * (cloud - .5) * (.25 + .75 * info.y);
  }
  c *= 1. + .2 * (info.x - .5) * info.y * smoothstep(.2, .75, light) * step(.0001, wind.x);
  // plastic and wet things flash when the view changes
  if (glint > 0.) c *= 1. + glint * smoothstep(.45, .95, light) * sin(uv.x * 37. + uv.y * 23. + 5. * sin(uv.y * 9. - uv.x * 4.) + eye.x * 160. + eye.y * 90. + t * .7);
  if (sun.z > 0.) {
    vec2 v = (uv - sun.xy) * vec2(lens.w, 1.);
    float r = length(v), a = atan(v.y, v.x);
    float rays = .62 + .38 * sin(a * 7. + t * .11) * sin(a * 13. - t * .17 + 1.);
    float b = exp(-r * r / (sun.w * sun.w)) * (.94 + .06 * sin(t * 1.3)) + .55 * exp(-r / (sun.w * 2.6)) * rays;
    c = s.a - (s.a - c) * (1. - clamp(glow * sun.z * b * (1. - .7 * info.z), 0., 1.));
  }
  color = vec4(c, s.a) * smoothstep(.1, .42, z); // what comes too close fades
}`];

const motes = [`#version 300 es
precision highp float;
layout(location = 0) in vec4 seed;
uniform vec4 frame, lens, wind;
uniform vec3 eye;
uniform vec2 dust;
out float shine;
void main() {
  float t = wind.w, z = mix(lens.x * .7, lens.z * 1.5, seed.z);
  vec2 r = vec2(fract(seed.x + t * (.008 + .02 * seed.w)), fract(seed.y - t * .006 * (seed.w - .35)));
  vec2 q = frame.xy + (r - .5) * 2.5 * frame.zw + .012 * vec2(sin(t * .9 + seed.x * 40.), cos(t * .7 + seed.y * 40.));
  vec3 c = vec3(q * z, z) - vec3(eye.xy + frame.xy * eye.z, eye.z);
  c.xy += eye.xy * c.z / lens.z;
  vec2 e = min(r, 1. - r);
  shine = dust.x * smoothstep(0., .12, min(e.x, e.y)) * (.35 + .65 * pow(.5 + .5 * sin(t * (.8 + seed.w) + seed.x * 60.), 3.)) * smoothstep(.1, .5, c.z);
  gl_PointSize = dust.y * (.0035 + .0075 * seed.w * seed.w) / max(c.z, .2) / frame.w * .5;
  gl_Position = vec4((c.xy - frame.xy * c.z) / frame.zw, ((c.z - .08) / (lens.y * 1.4) * 2. - 1.) * c.z, c.z);
}`, `#version 300 es
precision highp float;
uniform vec3 glow;
in float shine;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  color = vec4(glow * shine * smoothstep(1., .1, r), 0.);
}`];

// A picture that leaves is blown away from left to right, as one sheet.
const leave = [`#version 300 es
layout(location = 0) in vec2 at;
out vec2 st;
void main() { st = at; gl_Position = vec4(at * 2. - 1., 0., 1.); }`, `#version 300 es
precision highp float;
uniform sampler2D shot;
uniform float gone;
in vec2 st;
out vec4 color;
void main() {
  float n = .5 + .22 * sin(st.y * 5.1 + 1.6 * sin(st.x * 3.7)) + .16 * sin(st.y * 11.3 - st.x * 4.9 + 2.) + .12 * sin(st.x * 9.1 + st.y * 2.7);
  color = texture(shot, st) * (1. - smoothstep(0., .8, gone * 1.85 - st.x * .6 - n * .45));
}`];

const pause = ms => new Promise(done => setTimeout(done, ms));
const frame = () => new Promise(done => (document.hidden ? setTimeout(done, 30) : requestAnimationFrame(done)));

/** Makes all programs at once and waits for them without holding up the page. */
async function programs(gl, list) {
  const made = list.map(pair => {
    const p = gl.createProgram();
    pair.forEach((text, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s);
    });
    gl.linkProgram(p);
    return p;
  });
  const { COMPLETION_STATUS_KHR: done } = gl.getExtension('KHR_parallel_shader_compile') ?? {};
  while (done && !gl.isContextLost() && !made.every(p => gl.getProgramParameter(p, done))) await pause(12);
  return made.map(p => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  });
}

async function picture(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error('missing picture');
  const file = await answer.blob();
  if (self.createImageBitmap) return createImageBitmap(file, { premultiplyAlpha: 'premultiply' });
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  return img;
}

/** `light` is for phones: fewer points, and the blur of a flight is left out. */
export function createEngine(canvas, { light = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL 2');
  let whole, cut, air, out;
  const ready = programs(gl, [scene, [scene[0], scene[1].replace('//CUT', '#define CUT')], motes, leave]).then(all => { [whole, cut, air, out] = all; });

  const [COLS, ROWS] = light ? LIGHT : FINE;
  const points = new Float32Array((COLS + 1) * (ROWS + 1) * 2), index = new Uint16Array(COLS * ROWS * 6);
  for (let y = 0, i = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) { points[i++] = x / COLS; points[i++] = y / ROWS; }
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const a = y * (COLS + 1) + x, b = a + COLS + 1;
    index.set([a, b, a + 1, a + 1, b, b + 1], i); i += 6;
  }
  const mesh = gl.createVertexArray(), specks = gl.createVertexArray();
  const attach = (vao, data, size) => { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); };
  attach(mesh, points, 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  attach(specks, Float32Array.from({ length: MOTES * 4 }, random), 4);
  const plain = gl.createVertexArray();
  attach(plain, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2);
  gl.bindVertexArray(null);

  // the sheet on which a leaving picture is painted first
  const sheet = gl.createFramebuffer(), face = gl.createTexture(), deep = gl.createRenderbuffer();
  let sheetSize = '';
  function useSheet(w, h) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, face);
    if (sheetSize !== `${w}x${h}`) {
      sheetSize = `${w}x${h}`;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindRenderbuffer(gl.RENDERBUFFER, deep);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, face, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const known = new Map();

  function texture(img, grey) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    else { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, grey ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  return {
    /** Fetches a photo with its map, and what stands in front of it with a map of its own. Kept until `drop`. */
    load(name, urls) {
      if (!known.has(name)) {
        known.set(name, Promise.all([...urls.map(picture), ready]).then(async all => {
          all.pop();
          const r = { width: all[0].width, height: all[0].height, parts: [] };
          for (let i = 0; i < all.length; i += 2) {
            await frame(); // one part for each frame, so what already moves does not stumble
            if (gl.isContextLost()) throw new Error('context lost');
            r.parts.push([texture(all[i]), texture(all[i + 1], true)]);
          }
          all.forEach(p => p.close?.());
          return r;
        }).catch(e => { known.delete(name); throw e; }));
      }
      return known.get(name);
    },
    drop(name) {
      known.get(name)?.then(r => r.parts.flat().forEach(t => gl.deleteTexture(t)), () => {});
      known.delete(name);
    },
    /** Paints pictures over each other, the last one on top. */
    draw(layers, w, h) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const { art, set, time, eye, zoom = 1, blur = 0, gone = 0, breeze = 1 } of layers) {
        if (gone > 0) useSheet(w, h);
        const ratio = art.width / art.height, view = w / h;
        const high = Math.min(1, ratio / view), wide = high * view, [px, py] = set.at;
        const frame = [(wide - ratio) / 2 + (ratio - wide) * px, (1 - high) / 2 - (1 - high) * py, wide / 2 / zoom, high / 2 / zoom];
        const lens = [set.near, set.far, set.focus, ratio];
        const wind = [set.sway * breeze, set.flutter * breeze, set.lean, time];
        const sun = set.sun ? [...set.sun] : [0, 0, 0, 1], glow = set.glow ?? [1, 0.92, 0.75];
        sun[2] *= breeze;
        const common = u => { gl.uniform4fv(u.frame, frame); gl.uniform4fv(u.lens, lens); gl.uniform4fv(u.wind, wind); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.glow, glow); };
        const px1 = art.height * frame[3] * 2 / h; // photo pixels for one pixel of the screen
        gl.enable(gl.DEPTH_TEST);
        gl.bindVertexArray(mesh);
        for (const [i, [photo, map]] of art.parts.entries()) {
          const main = i ? cut : whole;
          if (i < 2) {
            gl.useProgram(main.p);
            gl.uniform1i(main.u.photo, 0); gl.uniform1i(main.u.map, 1);
            common(main.u);
            gl.uniform2f(main.u.look, light ? 0 : blur * px1, set.clouds * breeze);
            gl.uniform4fv(main.u.sun, sun);
            gl.uniform1f(main.u.glint, (set.glint ?? 0) * breeze);
            gl.uniform2f(main.u.texel, 1 / art.width, 1 / art.height);
          }
          gl.clear(gl.DEPTH_BUFFER_BIT); // a part always covers the parts behind it
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, photo);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, map);
          gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        }
        if (set.dust) {
          gl.useProgram(air.p);
          common(air.u);
          gl.uniform2f(air.u.dust, set.dust * breeze * (1 - gone), h);
          gl.depthMask(false);
          gl.bindVertexArray(specks);
          gl.drawArrays(gl.POINTS, 0, MOTES);
          gl.depthMask(true);
        }
        if (gone > 0) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.useProgram(out.p);
          gl.disable(gl.DEPTH_TEST);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, face);
          gl.uniform1i(out.u.shot, 0); gl.uniform1f(out.u.gone, gone);
          gl.bindVertexArray(plain);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    },
    dispose() { for (const name of [...known.keys()]) this.drop(name); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
