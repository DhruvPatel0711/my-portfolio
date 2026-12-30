import { useEffect, useRef, useState } from 'react';
// The earlier avatar and photo are kept in assets/ (avatar.webp, portrait-cutout.webp) but are not used.
// To switch back, point these two imports at them.
import avatarUrl from '../../assets/portrait-2-avatar.webp';
import photoUrl from '../../assets/portrait-2-cutout.webp';

// Full-bleed WebGL2 hero stage, rebuilt after the landonorris.com hero:
//  1. a grid background that the fluid field bends and lights up
//  2. a small fluid field (semi-Lagrangian advection + dissipation) fed by cursor movement
//  3. composite: background, illustrated avatar, and the real photo wherever the fluid is "wet",
//     so the reveal is a liquid trail that swirls and dries out instead of a shape under the cursor.
// Falls back to the plain avatar image when WebGL2 or float render targets are unavailable.

const VERT = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
void main() { gl_Position = vec4(P[gl_VertexID], 0., 1.); }`;

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=nm.x; p1*=nm.y; p2*=nm.z; p3*=nm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

// fluid step: r = wetness, gb = velocity (uv/s). Self-advect, dissipate, add a splat along the cursor.
const SIM = `#version 300 es
precision highp float;
uniform sampler2D uState; uniform vec2 uSize; uniform float uAspect, uDt, uSplat, uRadius;
uniform vec2 uMouse, uVel;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 vel = texture(uState, uv).gb;
  vec4 a = texture(uState, uv - vel * uDt);
  float wet = a.r * 0.985;
  vec2 v = a.gb * 0.972;
  vec2 d = (uv - uMouse) * vec2(uAspect, 1.);
  float g = exp(-dot(d, d) / uRadius) * uSplat;
  wet += g * 0.9;
  v += uVel * g;
  o = vec4(min(wet, 1.4), v, 1.);
}`;

const DRAW = `#version 300 es
precision highp float;
uniform sampler2D uField, uAvatar, uPhoto;
uniform vec2 uRes, uMouse; uniform vec4 uRect; uniform vec3 uBg, uLine;
uniform float uTime, uReveal, uCell;
out vec4 o;
${NOISE}
void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  vec4 field = texture(uField, uv);

  // 1) grid pushed around by the fluid: lines are sampled at positions shifted by the flow velocity
  vec2 q = (frag - field.gb * uCell * 1.1) / uCell;
  vec2 d = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
  float line = 1. - min(min(d.x, d.y), 1.);
  vec2 cm = (uv - uMouse) * vec2(aspect, 1.);
  float near = exp(-dot(cm, cm) * 40.);
  vec2 cc = (uv - 0.5) * vec2(aspect, 1.);
  float vig = 1. - smoothstep(0.5, 1.2, length(cc));
  float strength = (0.14 + 0.5 * clamp(field.r, 0., 1.) + 0.3 * near) * (0.3 + 0.7 * vig);
  vec3 col = mix(uBg, uLine, line * strength);

  // 2) portrait rect; the intro slides it up with a noisy edge (uReveal 0 -> 1)
  vec2 iuv = (frag - uRect.xy) / uRect.zw;
  iuv.y -= (1. - uReveal) * 0.35;
  float inRect = step(0., iuv.x) * step(iuv.x, 1.) * step(0., iuv.y) * step(iuv.y, 1.);
  float edge = uReveal * 1.25 - (1. - iuv.y) + snoise(vec3(iuv * 6., uTime * 0.2)) * 0.08;
  float shown = inRect * step(0., edge);
  vec2 tuv = vec2(iuv.x, 1. - iuv.y);
  vec4 av = texture(uAvatar, tuv) * shown;
  vec4 ph = texture(uPhoto, tuv) * shown;
  col = mix(col, av.rgb, av.a);

  // 3) liquid reveal: where the fluid is wet (with a little noise on the edge), show the real photo
  float wet = field.r + snoise(vec3(frag / uCell * 0.35, uTime * 0.6)) * 0.06;
  float mask = smoothstep(0.22, 0.26, wet);
  col = mix(col, ph.rgb, mask * ph.a);
  // thin bright rim along the edge of the wet area, so the liquid reads even where photo and avatar are close in tone
  float rim = smoothstep(0.17, 0.22, wet) * (1. - smoothstep(0.24, 0.3, wet));
  col = mix(col, uLine, rim * 0.5 * (av.a + ph.a > 0. ? 1. : 0.));

  o = vec4(col, 1.);
}`;

const compile = (gl, type, src) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
  return s;
};
const program = (gl, frag) => {
  const v = compile(gl, gl.VERTEX_SHADER, VERT), f = compile(gl, gl.FRAGMENT_SHADER, frag);
  if (!v || !f) return null;
  const p = gl.createProgram();
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(p, i);
    u[info.name] = gl.getUniformLocation(p, info.name);
  }
  return { p, u };
};
const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

const IMG_ASPECT = 1122 / 1402;
const SIM_SCALE = 0.25;     // fluid grid relative to the canvas
const STEP = 1 / 60;
const INTRO_DELAY = 1.15;   // s, matches the load intro
const INTRO_DUR = 1.1;

export default function HeroStage() {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = wrap.current, cv = canvas.current;
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) { setFallback(true); return; }
    const sim = program(gl, SIM), draw = program(gl, DRAW);
    if (!sim || !draw) { setFallback(true); return; }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vao = gl.createVertexArray();
    const onLost = (e) => { e.preventDefault(); setFallback(true); }; // GPU reset or tab eviction: show the plain avatar
    cv.addEventListener('webglcontextlost', onLost);

    const tex = (w, h, data, float) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    let fields = [], fbos = [], cur = 0, simW = 1, simH = 1;
    let W = 1, H = 1, ratio = 1, rect = [0, 0, 1, 1];
    let avatarTex = null, photoTex = null;

    const resize = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = el.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width * ratio)); H = Math.max(1, Math.round(r.height * ratio));
      cv.width = W; cv.height = H;
      // portrait: centered, bottom aligned, ~96% of the stage height (narrower screens fit width)
      // big, centered, cropped by the bottom edge: head near the top, down to mid torso
      let ih = H * 1.28, iw = ih * IMG_ASPECT;
      if (iw > W * 1.4) { iw = W * 1.4; ih = iw / IMG_ASPECT; }
      const top = Math.max(H * 0.07 - 0.18 * ih, H - ih); // head top ~7% down; never leave a gap at the bottom
      rect = [(W - iw) / 2, H - top - ih, iw, ih];
      const sw = Math.max(16, Math.round(W * SIM_SCALE)), sh = Math.max(16, Math.round(H * SIM_SCALE));
      if (sw === simW && sh === simH && fields.length) return;
      fields.forEach((t) => gl.deleteTexture(t)); fbos.forEach((f) => gl.deleteFramebuffer(f));
      simW = sw; simH = sh;
      fields = [tex(sw, sh, null, true), tex(sw, sh, null, true)];
      fbos = fields.map((t) => {
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        return f;
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    // pointer -> uv (y up) and velocity in uv/s
    const mouse = { x: 0.5, y: 0.4, vx: 0, vy: 0, t: 0, moved: false };
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      const now = performance.now() / 1000;
      const dt = Math.max(1 / 240, now - mouse.t);
      if (mouse.t && x >= -0.05 && x <= 1.05 && y >= -0.05 && y <= 1.05) {
        mouse.vx = (x - mouse.x) / dt; mouse.vy = (y - mouse.y) / dt;
        mouse.moved = true;
      }
      mouse.x = x; mouse.y = y; mouse.t = now;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    // tap (touch has no hover): a burst of widening, swirling splats at the touch point ripples the liquid open
    const TAP_STEPS = 26;
    let tap = 0;
    const onDown = (e) => {
      if (e.pointerType === 'mouse') return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      mouse.x = x; mouse.y = y;
      mouse.vx = mouse.vy = 0; mouse.t = performance.now() / 1000;
      tap = TAP_STEPS;
    };
    window.addEventListener('pointerdown', onDown, { passive: true });

    let raf = 0, last = 0, acc = 0, time = 0, visible = true, alive = true;
    const start = performance.now() / 1000;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); });
    io.observe(el);
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    function step() {
      const speed = Math.hypot(mouse.vx, mouse.vy);
      let splat = mouse.moved ? Math.min(1, 0.35 + speed * 1.4) : 0; // any real movement wets the field
      let radius = 0.006 + Math.min(speed, 3) * 0.0015;
      let vx = Math.max(-4, Math.min(4, mouse.vx)) * 0.35, vy = Math.max(-4, Math.min(4, mouse.vy)) * 0.35;
      if (tap > 0) {
        const k = TAP_STEPS - tap--, a = k * 0.9;
        splat = 1; radius = 0.012 + k * 0.0022; vx = Math.cos(a) * 0.9; vy = Math.sin(a) * 0.9;
      }
      gl.useProgram(sim.p);
      gl.viewport(0, 0, simW, simH);
      gl.uniform2f(sim.u.uSize, simW, simH);
      gl.uniform1f(sim.u.uAspect, W / H);
      gl.uniform1f(sim.u.uDt, STEP);
      gl.uniform1f(sim.u.uSplat, splat);
      gl.uniform1f(sim.u.uRadius, radius);
      gl.uniform2f(sim.u.uMouse, mouse.x, mouse.y);
      gl.uniform2f(sim.u.uVel, vx, vy);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fields[cur]);
      gl.uniform1i(sim.u.uState, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbos[1 - cur]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cur = 1 - cur;
      mouse.moved = false;
      mouse.vx *= 0.8; mouse.vy *= 0.8;
    }

    function frame(now) {
      raf = 0;
      if (!alive || !avatarTex) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : STEP);
      last = now;
      if (!reduce) time += dt;
      acc += dt;
      gl.bindVertexArray(vao);
      let n = 0;
      while (acc >= STEP && n < 4) { step(); acc -= STEP; n++; }

      const t = now / 1000 - start - INTRO_DELAY;
      const reveal = reduce ? 1 : Math.min(1, Math.max(0, t / INTRO_DUR));
      const eased = 1 - Math.pow(1 - reveal, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(draw.p);
      gl.uniform2f(draw.u.uRes, W, H);
      gl.uniform2f(draw.u.uMouse, mouse.x, mouse.y);
      gl.uniform4f(draw.u.uRect, rect[0], rect[1], rect[2], rect[3]);
      gl.uniform1f(draw.u.uTime, time);
      gl.uniform1f(draw.u.uCell, 28 * ratio);
      gl.uniform3f(draw.u.uBg, 0.039, 0.039, 0.039);
      gl.uniform3f(draw.u.uLine, 1, 1, 1);
      gl.uniform1f(draw.u.uReveal, eased);
      [[fields[cur], 'uField'], [avatarTex, 'uAvatar'], [photoTex, 'uPhoto']].forEach(([tx, name], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.uniform1i(draw.u[name], i);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible) raf = requestAnimationFrame(frame);
    }

    resize();
    Promise.all([loadImage(avatarUrl), loadImage(photoUrl)]).then(([a, p]) => {
      if (!alive) return;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      avatarTex = tex(0, 0, a, false);
      photoTex = tex(0, 0, p, false);
      raf = requestAnimationFrame(frame);
    }).catch(() => setFallback(true));

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('webglcontextlost', onLost);
      // free GPU memory (the canvas can be remounted in dev StrictMode, so no loseContext() here)
      if (!gl.isContextLost()) {
        [...fields, avatarTex, photoTex].forEach((t) => t && gl.deleteTexture(t));
        fbos.forEach((f) => gl.deleteFramebuffer(f));
        gl.deleteVertexArray(vao); gl.deleteProgram(sim.p); gl.deleteProgram(draw.p);
      }
    };
  }, []);

  return (
    <div ref={wrap} className="hs">
      {fallback
        ? <img className="hs-fallback" src={avatarUrl} alt="Illustrated avatar of Dhruv Patel" />
        : <canvas ref={canvas} className="hs-canvas" role="img" aria-label="Illustrated avatar of Dhruv Patel" />}
    </div>
  );
}
