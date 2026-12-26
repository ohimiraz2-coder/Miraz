import{nt as e,tt as t}from"./app-Ashp6p37.js";var n=180,r=320,i=110,a=[`#version 300 es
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
  if (s.a < .004) discard;
  vec3 c = s.rgb;
  float light = dot(c, vec3(.3, .59, .11)) / s.a;
  // cloud shadows drift over the ground, and awns catch the light when a gust bends them
  vec2 w = spot.xz * .8 - vec2(t * .16, t * .05);
  float cloud = .5 + .25 * sin(w.x * 1.7 + 1.3 * sin(w.y * 1.1)) + .25 * sin(w.y * 2.3 + w.x * .9 + 1.7);
  c *= 1. + look.y * (cloud - .5) * (.25 + .75 * info.y);
  c *= 1. + .2 * (info.x - .5) * info.y * smoothstep(.2, .75, light) * step(.0001, wind.x);
  // plastic and wet things flash when the view changes
  c *= 1. + glint * smoothstep(.45, .95, light) * sin(uv.x * 37. + uv.y * 23. + 5. * sin(uv.y * 9. - uv.x * 4.) + eye.x * 160. + eye.y * 90. + t * .7);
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
}`];function c(e,[t,n]){let r=e.createProgram();for(let[i,a]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let t=e.createShader(i);e.shaderSource(t,a),e.compileShader(t),e.attachShader(r,t),e.deleteShader(t)}if(e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r)||`shader`);let i={};for(let t=0;t<e.getProgramParameter(r,e.ACTIVE_UNIFORMS);t++){let{name:n}=e.getActiveUniform(r,t);i[n]=e.getUniformLocation(r,n)}return{p:r,u:i}}async function l(e){let t=await fetch(e);if(!t.ok)throw Error(`missing picture`);let n=await t.blob();if(self.createImageBitmap)return createImageBitmap(n,{premultiplyAlpha:`premultiply`});let r=new Image;return r.src=URL.createObjectURL(n),await r.decode(),r}function u(e){let t=e.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!0,premultipliedAlpha:!0,powerPreference:`low-power`});if(!t)throw Error(`no WebGL 2`);let u=c(t,a),d=c(t,o),f=c(t,s),p=new Float32Array(116202),m=new Uint32Array(n*r*6);for(let e=0,t=0;e<=r;e++)for(let i=0;i<=n;i++)p[t++]=i/n,p[t++]=e/r;for(let e=0,t=0;e<r;e++)for(let r=0;r<n;r++){let i=e*181+r,a=i+n+1;m.set([i,a,i+1,i+1,a,a+1],t),t+=6}let h=t.createVertexArray(),g=t.createVertexArray(),_=(e,n,r)=>{t.bindVertexArray(e),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,n,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,r,t.FLOAT,!1,0,0)};_(h,p,2),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,m,t.STATIC_DRAW);let v=7;_(g,Float32Array.from({length:440},()=>(v=v*16807%0x7fffffff)/0x7fffffff),4);let y=t.createVertexArray();_(y,new Float32Array([0,0,1,0,0,1,1,1]),2),t.bindVertexArray(null);let b=t.createFramebuffer(),x=t.createTexture(),S=t.createRenderbuffer(),C=``;function w(e,n){if(t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,x),C!==`${e}x${n}`){C=`${e}x${n}`,t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,e,n,0,t.RGBA,t.UNSIGNED_BYTE,null);for(let[e,n]of[[t.TEXTURE_MIN_FILTER,t.LINEAR],[t.TEXTURE_MAG_FILTER,t.LINEAR],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,e,n);t.bindRenderbuffer(t.RENDERBUFFER,S),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT16,e,n),t.bindFramebuffer(t.FRAMEBUFFER,b),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,x,0),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,S)}t.bindFramebuffer(t.FRAMEBUFFER,b),t.clear(t.COLOR_BUFFER_BIT)}t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.clearColor(0,0,0,0);let T=new Map;function E(e,n){let r=t.createTexture();return t.bindTexture(t.TEXTURE_2D,r),t.pixelStorei(t.UNPACK_ALIGNMENT,1),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),n?t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,e):(t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,t.RGBA,t.UNSIGNED_BYTE,e),t.generateMipmap(t.TEXTURE_2D)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n?t.LINEAR:t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),r}return{load(e,n){return T.has(e)||T.set(e,Promise.all(n.map(l)).then(e=>{if(t.isContextLost())throw Error(`context lost`);let n={width:e[0].width,height:e[0].height,parts:[]};for(let t=0;t<e.length;t+=2)n.parts.push([E(e[t]),E(e[t+1],!0)]);return e.forEach(e=>e.close?.()),n}).catch(t=>{throw T.delete(e),t})),T.get(e)},drop(e){T.get(e)?.then(e=>e.parts.flat().forEach(e=>t.deleteTexture(e)),()=>{}),T.delete(e)},draw(n,r,a){(e.width!==r||e.height!==a)&&(e.width=r,e.height=a),t.viewport(0,0,r,a),t.clear(t.COLOR_BUFFER_BIT);for(let{art:e,set:o,time:s,eye:c,zoom:l=1,blur:p=0,gone:_=0,breeze:v=1}of n){_>0&&w(r,a);let n=e.width/e.height,b=r/a,S=Math.min(1,n/b),C=S*b,[T,E]=o.at,D=[(C-n)/2+(n-C)*T,(1-S)/2-(1-S)*E,C/2/l,S/2/l],O=[o.near,o.far,o.focus,n],k=[o.sway*v,o.flutter*v,o.lean,s],A=o.sun?[...o.sun]:[0,0,0,1],j=o.glow??[1,.92,.75];A[2]*=v;let M=e=>{t.uniform4fv(e.frame,D),t.uniform4fv(e.lens,O),t.uniform4fv(e.wind,k),t.uniform3fv(e.eye,c),t.uniform3fv(e.glow,j)};t.useProgram(u.p),t.uniform1i(u.u.photo,0),t.uniform1i(u.u.map,1),M(u.u);let N=e.height*D[3]*2/a;t.uniform2f(u.u.look,p*N,o.clouds*v),t.uniform4fv(u.u.sun,A),t.uniform1f(u.u.glint,(o.glint??0)*v),t.uniform2f(u.u.texel,1/e.width,1/e.height),t.enable(t.DEPTH_TEST),t.bindVertexArray(h);for(let[n,r]of e.parts)t.clear(t.DEPTH_BUFFER_BIT),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,r),t.drawElements(t.TRIANGLES,m.length,t.UNSIGNED_INT,0);o.dust&&(t.useProgram(d.p),M(d.u),t.uniform2f(d.u.dust,o.dust*v*(1-_),a),t.depthMask(!1),t.bindVertexArray(g),t.drawArrays(t.POINTS,0,i),t.depthMask(!0)),_>0&&(t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(f.p),t.disable(t.DEPTH_TEST),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,x),t.uniform1i(f.u.shot,0),t.uniform1f(f.u.gone,_),t.bindVertexArray(y),t.drawArrays(t.TRIANGLE_STRIP,0,4))}},dispose(){for(let e of[...T.keys()])this.drop(e);t.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var d=1.08,f=1.6,p=e=>Math.max(0,Math.min(1,e)),m=e=>(e=p(e))*e*(3-2*e),h=(e,t=1)=>[.017*t*Math.sin(e*.42),.008*t*Math.sin(e*.31),.06*(1-Math.cos(e*.24))];async function g(n,{media:r,start:i,small:a=!1}){let o=u(n),s=1,c=1,l=0,g=f,_=null,v=null,y=i,b=!1,x=0,S=0,C=0,w=0,T=0,E=e=>o.load(e,t(e,a).map(r)),D=async t=>({name:t,set:e[t],art:await E(t),age:0});try{_=await D(i)}catch(e){throw o.dispose(),e}let O=e=>{let[t,n,r]=h(e.age);return[t+C*.013+T,n+w*.007,r]};return{async go(e){if(y=e,e===_.name)return;let t=await D(e);b||y!==e||e===_.name||(v&&o.drop(v.name),v=_,_=t,g=0)},warm(e){E(e).catch(()=>{})},point(e,t){x=e,S=t},turn(e){T=Math.max(-.022,Math.min(.022,T-e*.0016))},resize(e,t,n=1){s=Math.max(1,Math.round(e*n)),c=Math.max(1,Math.round(t*n))},frame(e){e=Math.max(0,Math.min(e,.05)),l+=e,g+=e,_.age+=e;let t=p(g/f),n=1-.05**e;C+=(x-C)*n,w+=(S-w)*n,T*=.25**e;let r=(1-t)*(1-t),i=[{art:_.art,set:_.set,time:l,eye:O(_),zoom:d*(1+(v?.14*r:0)),blur:v?7*r:0,breeze:m(_.age/1.8)}];if(v){v.age+=e;let n=O(v);n[2]+=.62*t*t*(1.6-.6*t),i.push({art:v.art,set:v.set,time:l,eye:n,zoom:d,blur:5*t*t,breeze:1,gone:Math.max(.001,m(t))}),t>=1&&(i.pop(),v.name!==_.name&&o.drop(v.name),v=null)}o.draw(i,s,c)},dispose(){b=!0,o.dispose()}}}export{g as createStage,h as n,u as r,d as t};