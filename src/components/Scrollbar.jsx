import { useEffect, useRef } from 'react';
import './Scrollbar.css';

// Page scrollbar drawn on a canvas: a white-hot energy ribbon (no rail or backdrop) that wobbles, brightens and
// sheds smoke in proportion to scroll speed, then settles. Native scrolling is untouched; this only observes
// the page scroll and lets you drag or click the rail. Adapted from a CodePen scrollbar, recoloured to the
// monochrome theme. Shown on fine-pointer desktops only (Scrollbar.css), where the native bar is hidden.
const CFG = {
  barWidth: 36, trackX: 22, trackWidth: 7, trackPadding: 18, minThumb: 72,
  idleWave: 1, activeWave: 9, idleGlow: 10, activeGlow: 26, energyDecay: 10,
  smokeRate: 8, smokeLife: 1.15,
};
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;

function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
  p.closePath();
  return p;
}

export default function Scrollbar() {
  const bar = useRef(null);
  const cv = useRef(null);

  useEffect(() => {
    const el = bar.current, canvas = cv.current, ctx = canvas.getContext('2d');
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    let H = 0, maxScroll = 0, trackStart = 0, trackLength = 0, thumbH = 0, travel = 0, thumbY = 0;
    let activity = 0, time = 0, lastTime = performance.now(), lastDraw = 0, lastScroll = window.scrollY;
    let dragging = false, dragOffset = 0, smoke = [], smokeAcc = 0, raf = 0, alive = true;
    const root = document.documentElement;

    function syncThumb() {
      const p = maxScroll ? window.scrollY / maxScroll : 0;
      thumbY = trackStart + clamp(p, 0, 1) * travel;
    }
    function resize() {
      H = window.innerHeight;
      const SH = root.scrollHeight;
      maxScroll = Math.max(0, SH - H);
      el.hidden = maxScroll <= 1;
      trackStart = CFG.trackPadding;
      trackLength = H - CFG.trackPadding * 2;
      thumbH = Math.min(Math.max(CFG.minThumb, trackLength * (H / Math.max(SH, 1))), trackLength);
      travel = Math.max(0, trackLength - thumbH);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(CFG.barWidth * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${CFG.barWidth}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      syncThumb();
    }

    function waveOffset(y, t, amp) {
      const env = Math.pow(Math.sin(t * Math.PI), 0.62);
      return (Math.sin(y * 0.052 + time * 3.4) * 0.48 + Math.sin(y * 0.021 - time * 2.3) * 0.3
        + Math.sin(y * 0.112 + time * 5.4) * 0.17 + Math.sin(y * 0.176 - time * 3.8) * 0.05) * amp * env;
    }
    function ribbon(y1, y2, maxW, amp, tip = 0.2) {
      const L = [], R = [], n = Math.max(30, Math.round((y2 - y1) / 3));
      for (let i = 0; i <= n; i++) {
        const t = i / n, y = lerp(y1, y2, t);
        const w = tip + (maxW - tip) * Math.pow(Math.sin(t * Math.PI), 0.52);
        const x = CFG.trackX + waveOffset(y, t, amp);
        L.push([x - w / 2, y]); R.push([x + w / 2, y]);
      }
      const p = new Path2D();
      p.moveTo(...L[0]);
      for (let i = 1; i < L.length; i++) p.lineTo(...L[i]);
      for (let i = R.length - 1; i >= 0; i--) p.lineTo(...R[i]);
      p.closePath();
      return p;
    }
    function pass(path, color, shadow, blur) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = color; ctx.shadowColor = shadow; ctx.shadowBlur = blur;
      ctx.fill(path);
      ctx.restore();
    }
    function drawThumb() {
      const y1 = thumbY, y2 = thumbY + thumbH;
      const amp = reduced ? 0 : CFG.idleWave + activity * CFG.activeWave;
      const bloom = ribbon(y1, y2, 13 + activity * 7, amp * 0.94, 0.18);
      const mid = ribbon(y1, y2, 7 + activity * 3.5, amp, 0.16);
      const heat = ribbon(y1, y2, 3.8 + activity * 1.6, amp * 1.025, 0.12);
      const core = ribbon(y1, y2, 1.25 + activity * 0.7, amp * 1.05, 0.07);
      pass(bloom, `rgba(244,244,244,${0.05 + activity * 0.1})`, 'rgba(244,244,244,.6)', CFG.idleGlow + activity * CFG.activeGlow);
      pass(mid, `rgba(220,220,220,${0.22 + activity * 0.26})`, 'rgba(240,240,240,.85)', 6 + activity * 16);
      pass(heat, `rgba(245,245,245,${0.8 + activity * 0.18})`, 'rgba(250,250,250,.9)', 4 + activity * 8);
      pass(core, `rgba(255,255,255,${0.92 + activity * 0.08})`, 'rgba(255,255,255,.95)', 2 + activity * 4);
    }

    function spawnSmoke(dt) {
      if (reduced || activity < 0.12) return;
      smokeAcc += dt * CFG.smokeRate * activity;
      while (smokeAcc >= 1) {
        smokeAcc--;
        smoke.push({
          x: CFG.trackX - Math.random() * 2, y: thumbY + Math.random() * thumbH,
          vx: -5 - Math.random() * 10, vy: -2 - Math.random() * 6, age: 0, life: CFG.smokeLife * (0.8 + Math.random() * 0.45),
          size: 7 + Math.random() * 8, grow: 16 + Math.random() * 20, alpha: 0.012 + Math.random() * 0.016 + activity * 0.02,
        });
      }
      if (smoke.length > 55) smoke.splice(0, smoke.length - 55);
    }
    function updateSmoke(dt) {
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i];
        p.age += dt;
        if (p.age >= p.life) { smoke.splice(i, 1); continue; }
        const d = Math.exp(-dt * 1.2);
        p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    function drawSmoke() {
      if (!smoke.length) return;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      smoke.forEach((p) => {
        const t = p.age / p.life, a = p.alpha * Math.sin(t * Math.PI), r = p.size + p.grow * t;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.45, `rgba(225,225,225,${a * 0.45})`);
        g.addColorStop(1, 'rgba(225,225,225,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!alive || el.hidden || !el.offsetWidth) return; // hidden on touch / narrow screens, or nothing to scroll
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!reduced) { time += dt; if (!dragging) activity *= Math.exp(-CFG.energyDecay * dt); } else activity = 0;
      const idle = activity < 0.01 && !smoke.length && !dragging;
      if (idle && now - lastDraw < 50) return; // settled: the idle shimmer only needs ~20 fps
      lastDraw = now;
      spawnSmoke(dt); updateSmoke(dt);
      ctx.clearRect(0, 0, CFG.barWidth, H);
      drawSmoke(); drawThumb(); // no rail: just the ribbon floats at the edge
    }

    const onScroll = () => {
      const y = window.scrollY;
      activity = Math.min(1, activity + Math.abs(y - lastScroll) / 180);
      lastScroll = y;
      syncThumb();
    };
    const pointerY = (e) => e.clientY - el.getBoundingClientRect().top;
    const isThumb = (y) => y >= thumbY - 8 && y <= thumbY + thumbH + 8;
    const dragTo = (y) => {
      const p = clamp((y - dragOffset - trackStart) / Math.max(travel, 1), 0, 1);
      window.scrollTo({ top: p * maxScroll, behavior: 'instant' });
    };
    const onMove = (e) => {
      const y = pointerY(e);
      if (dragging) { dragTo(y); activity = 1; return; }
      el.classList.toggle('is-over-thumb', isThumb(y));
    };
    const onLeave = () => { if (!dragging) el.classList.remove('is-over-thumb'); };
    const onDown = (e) => {
      e.preventDefault();
      const y = pointerY(e);
      if (isThumb(y)) {
        dragging = true; dragOffset = y - thumbY; activity = 1;
        el.classList.add('is-dragging');
        el.setPointerCapture(e.pointerId);
        return;
      }
      dragOffset = thumbH / 2; // click on the rail jumps there
      dragTo(y);
      activity = Math.max(activity, 0.55);
    };
    const release = (e) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-dragging');
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    const onMotion = (e) => { reduced = e.matches; activity = 0; smoke.length = 0; };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    mq.addEventListener('change', onMotion);
    const ro = new ResizeObserver(resize); // page height changes as sections load
    ro.observe(root); ro.observe(document.body);
    resize();
    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      mq.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div ref={bar} className="sb" aria-hidden="true">
      <canvas ref={cv} />
    </div>
  );
}
