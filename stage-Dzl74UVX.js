import{d as e,u as t}from"./base-DbO-Glhd.js";var n=[96,170],r=[54,96],i=110,a=[`#version 300 es
precision highp float;
layout(location = 0) in vec2 at;
uniform sampler2D map;
uniform vec4 frame, lens, wind;
uniform vec3 eye;
out vec2 uv;
out vec3 spot;
out vec4 info;

float gust(vec2 p, float t) {
  float a = p.x * 1.4 + p.y * .5;
  return .5 + .28 * sin(a * 1.7 - t * 1.05 + .9 * sin(p.y * .7 - t * .31)) + .22 * sin(a * 3.1 - t * 1.73 + p.x * 1.3);
}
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
}`,`#version 300 es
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
}`],o=[`#version 300 es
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
}`,`#version 300 es
precision highp float;
uniform vec3 glow;
in float shine;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  color = vec4(glow * shine * smoothstep(1., .1, r), 0.);
}`],s=[`#version 300 es
layout(location = 0) in vec2 at;
out vec2 st;
void main() { st = at; gl_Position = vec4(at * 2. - 1., 0., 1.); }`,`#version 300 es
precision highp float;
uniform sampler2D shot;
uniform float gone;
in vec2 st;
out vec4 color;
void main() {
  float n = .5 + .22 * sin(st.y * 5.1 + 1.6 * sin(st.x * 3.7)) + .16 * sin(st.y * 11.3 - st.x * 4.9 + 2.) + .12 * sin(st.x * 9.1 + st.y * 2.7);
  color = texture(shot, st) * (1. - smoothstep(0., .8, gone * 1.85 - st.x * .6 - n * .45));
}`],c=e=>new Promise(t=>setTimeout(t,e)),l=()=>new Promise(e=>document.hidden?setTimeout(e,30):requestAnimationFrame(e));async function u(e,t){let n=t.map(t=>{let n=e.createProgram();return t.forEach((t,r)=>{let i=e.createShader(r?e.FRAGMENT_SHADER:e.VERTEX_SHADER);e.shaderSource(i,t),e.compileShader(i),e.attachShader(n,i),e.deleteShader(i)}),e.linkProgram(n),n}),{COMPLETION_STATUS_KHR:r}=e.getExtension(`KHR_parallel_shader_compile`)??{};for(;r&&!e.isContextLost()&&!n.every(t=>e.getProgramParameter(t,r));)await c(12);return n.map(t=>{if(!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t)||`shader`);let n={};for(let r=0;r<e.getProgramParameter(t,e.ACTIVE_UNIFORMS);r++){let{name:i}=e.getActiveUniform(t,r);n[i]=e.getUniformLocation(t,i)}return{p:t,u:n}})}async function d(e){let t=await fetch(e);if(!t.ok)throw Error(`missing picture`);let n=await t.blob();if(self.createImageBitmap)return createImageBitmap(n,{premultiplyAlpha:`premultiply`});let r=new Image;return r.src=URL.createObjectURL(n),await r.decode(),r}function f(e,{light:t=!1}={}){let c=e.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!0,premultipliedAlpha:!0,powerPreference:`low-power`});if(!c)throw Error(`no WebGL 2`);let f,p,m,h,g=u(c,[a,[a[0],a[1].replace(`//CUT`,`#define CUT`)],o,s]).then(e=>{[f,p,m,h]=e}),[_,v]=t?r:n,y=new Float32Array((_+1)*(v+1)*2),b=new Uint16Array(_*v*6);for(let e=0,t=0;e<=v;e++)for(let n=0;n<=_;n++)y[t++]=n/_,y[t++]=e/v;for(let e=0,t=0;e<v;e++)for(let n=0;n<_;n++){let r=e*(_+1)+n,i=r+_+1;b.set([r,i,r+1,r+1,i,i+1],t),t+=6}let x=c.createVertexArray(),S=c.createVertexArray(),C=(e,t,n)=>{c.bindVertexArray(e),c.bindBuffer(c.ARRAY_BUFFER,c.createBuffer()),c.bufferData(c.ARRAY_BUFFER,t,c.STATIC_DRAW),c.enableVertexAttribArray(0),c.vertexAttribPointer(0,n,c.FLOAT,!1,0,0)};C(x,y,2),c.bindBuffer(c.ELEMENT_ARRAY_BUFFER,c.createBuffer()),c.bufferData(c.ELEMENT_ARRAY_BUFFER,b,c.STATIC_DRAW);let w=7;C(S,Float32Array.from({length:440},()=>(w=w*16807%0x7fffffff)/0x7fffffff),4);let T=c.createVertexArray();C(T,new Float32Array([0,0,1,0,0,1,1,1]),2),c.bindVertexArray(null);let E=c.createFramebuffer(),D=c.createTexture(),O=c.createRenderbuffer(),k=``;function A(e,t){if(c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,D),k!==`${e}x${t}`){k=`${e}x${t}`,c.texImage2D(c.TEXTURE_2D,0,c.RGBA8,e,t,0,c.RGBA,c.UNSIGNED_BYTE,null);for(let[e,t]of[[c.TEXTURE_MIN_FILTER,c.LINEAR],[c.TEXTURE_MAG_FILTER,c.LINEAR],[c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE],[c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE]])c.texParameteri(c.TEXTURE_2D,e,t);c.bindRenderbuffer(c.RENDERBUFFER,O),c.renderbufferStorage(c.RENDERBUFFER,c.DEPTH_COMPONENT16,e,t),c.bindFramebuffer(c.FRAMEBUFFER,E),c.framebufferTexture2D(c.FRAMEBUFFER,c.COLOR_ATTACHMENT0,c.TEXTURE_2D,D,0),c.framebufferRenderbuffer(c.FRAMEBUFFER,c.DEPTH_ATTACHMENT,c.RENDERBUFFER,O)}c.bindFramebuffer(c.FRAMEBUFFER,E),c.clear(c.COLOR_BUFFER_BIT)}c.enable(c.BLEND),c.blendFunc(c.ONE,c.ONE_MINUS_SRC_ALPHA),c.clearColor(0,0,0,0);let j=new Map;function M(e,t){let n=c.createTexture();return c.bindTexture(c.TEXTURE_2D,n),c.pixelStorei(c.UNPACK_ALIGNMENT,1),c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t?c.texImage2D(c.TEXTURE_2D,0,c.R8,c.RED,c.UNSIGNED_BYTE,e):(c.texImage2D(c.TEXTURE_2D,0,c.RGBA8,c.RGBA,c.UNSIGNED_BYTE,e),c.generateMipmap(c.TEXTURE_2D)),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,t?c.LINEAR:c.LINEAR_MIPMAP_LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,c.LINEAR),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,c.CLAMP_TO_EDGE),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,c.CLAMP_TO_EDGE),n}return{load(e,t){return j.has(e)||j.set(e,Promise.all([...t.map(d),g]).then(async e=>{e.pop();let t={width:e[0].width,height:e[0].height,parts:[]};for(let n=0;n<e.length;n+=2){if(await l(),c.isContextLost())throw Error(`context lost`);t.parts.push([M(e[n]),M(e[n+1],!0)])}return e.forEach(e=>e.close?.()),t}).catch(t=>{throw j.delete(e),t})),j.get(e)},drop(e){j.get(e)?.then(e=>e.parts.flat().forEach(e=>c.deleteTexture(e)),()=>{}),j.delete(e)},draw(n,r,a){(e.width!==r||e.height!==a)&&(e.width=r,e.height=a),c.viewport(0,0,r,a),c.clear(c.COLOR_BUFFER_BIT);for(let{art:e,set:o,time:s,eye:l,zoom:u=1,blur:d=0,gone:g=0,breeze:_=1}of n){g>0&&A(r,a);let n=e.width/e.height,v=r/a,y=Math.min(1,n/v),C=y*v,[w,E]=o.at,O=[(C-n)/2+(n-C)*w,(1-y)/2-(1-y)*E,C/2/u,y/2/u],k=[o.near,o.far,o.focus,n],j=[o.sway*_,o.flutter*_,o.lean,s],M=o.sun?[...o.sun]:[0,0,0,1],N=o.glow??[1,.92,.75];M[2]*=_;let P=e=>{c.uniform4fv(e.frame,O),c.uniform4fv(e.lens,k),c.uniform4fv(e.wind,j),c.uniform3fv(e.eye,l),c.uniform3fv(e.glow,N)},F=e.height*O[3]*2/a;c.enable(c.DEPTH_TEST),c.bindVertexArray(x);for(let[n,[r,i]]of e.parts.entries()){let a=n?p:f;n<2&&(c.useProgram(a.p),c.uniform1i(a.u.photo,0),c.uniform1i(a.u.map,1),P(a.u),c.uniform2f(a.u.look,t?0:d*F,o.clouds*_),c.uniform4fv(a.u.sun,M),c.uniform1f(a.u.glint,(o.glint??0)*_),c.uniform2f(a.u.texel,1/e.width,1/e.height)),c.clear(c.DEPTH_BUFFER_BIT),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,r),c.activeTexture(c.TEXTURE1),c.bindTexture(c.TEXTURE_2D,i),c.drawElements(c.TRIANGLES,b.length,c.UNSIGNED_SHORT,0)}o.dust&&(c.useProgram(m.p),P(m.u),c.uniform2f(m.u.dust,o.dust*_*(1-g),a),c.depthMask(!1),c.bindVertexArray(S),c.drawArrays(c.POINTS,0,i),c.depthMask(!0)),g>0&&(c.bindFramebuffer(c.FRAMEBUFFER,null),c.useProgram(h.p),c.disable(c.DEPTH_TEST),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,D),c.uniform1i(h.u.shot,0),c.uniform1f(h.u.gone,g),c.bindVertexArray(T),c.drawArrays(c.TRIANGLE_STRIP,0,4))}},dispose(){for(let e of[...j.keys()])this.drop(e);c.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var p=1.08,m=1.6,h=e=>Math.max(0,Math.min(1,e)),g=e=>(e=h(e))*e*(3-2*e),_=(e,t=1)=>[.017*t*Math.sin(e*.42),.008*t*Math.sin(e*.31),.06*(1-Math.cos(e*.24))];async function v(n,{media:r,start:i,small:a=!1,light:o=!1}){let s=f(n,{light:o}),c=o?2.2:1,l=1,u=1,d=0,v=m,y=null,b=null,x=i,S=!1,C=0,w=0,T=0,E=0,D=0,O=e=>s.load(e,t(e,a).map(r)),k=async t=>({name:t,set:e[t],art:await O(t),age:0});try{y=await k(i)}catch(e){throw s.dispose(),e}let A=e=>{let[t,n,r]=_(e.age),i=e.set.turn??1;return[(t+T*.013*c+D)*i,(n+E*.007*c)*i,r/i]};return{async go(e){if(x=e,e===y.name)return;let t=await k(e);S||x!==e||e===y.name||(b&&s.drop(b.name),b=y,y=t,v=0)},warm(e){O(e).catch(()=>{})},point(e,t){C=e,w=t},busy:()=>!!b||Math.abs(D)>.001,turn(e){D=Math.max(-.022,Math.min(.022,D-e*.0016))},resize(e,t,n=1){l=Math.max(1,Math.round(e*n)),u=Math.max(1,Math.round(t*n))},frame(e){e=Math.max(0,Math.min(e,.05)),d+=e,v+=e,y.age+=e;let t=h(v/m),n=1-.05**e;T+=(C-T)*n,E+=(w-E)*n,D*=.25**e;let r=(1-t)*(1-t),i=[{art:y.art,set:y.set,time:d,eye:A(y),zoom:p*(1+(b?.14*r:0)),blur:b?7*r:0,breeze:g(y.age/1.8)}];if(b){b.age+=e;let n=A(b);n[2]+=.62*t*t*(1.6-.6*t),i.push({art:b.art,set:b.set,time:d,eye:n,zoom:p,blur:5*t*t,breeze:1,gone:Math.max(.001,g(t))}),t>=1&&(i.pop(),b.name!==y.name&&s.drop(b.name),b=null)}s.draw(i,l,u)},dispose(){S=!0,s.dispose()}}}export{v as createStage,_ as n,f as r,p as t};