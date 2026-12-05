import { useCallback, useEffect, useRef, useState } from 'react';
import './DialNav.css';

// Rotary "reactor dial" navigation. The dial's center sits just past the right edge of the
// viewport, so only its left half is drawn. Section hexes sit on an inner circle; the labels sit
// on a concentric outer circle at the same angles, so each label lines up with its hex.
export const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

const STEP = 14;          // degrees between sections, shared by hexes and labels
const CENTER_OUT = 6;     // dial center sits this many px past the right edge
const LABEL_R = 282;      // label circle radius
const ITEM_R = 152;       // hex circle radius
const TILT = 0.3;         // label tilt as a fraction of its arc angle
const VISIBLE = 3;        // labels shown each side of the active one
const WHEEL_LOCK = 450;   // ms between wheel steps
const DRAG_PX = 56;       // finger travel per section on the touch edge handle

const scrollToSection = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

// Polar point with 0° at 9 o'clock and positive angles going up (clockwise on screen).
const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [-r * Math.cos(a), -r * Math.sin(a)];
};
const fx = (n) => n.toFixed(2);

const hexPoints = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = ((60 * i - 90) * Math.PI) / 180;
    return `${fx(cx + r * Math.cos(a))},${fx(cy + r * Math.sin(a))}`;
  }).join(' ');

// Static geometry, built once.
const TICKS = Array.from({ length: 29 }, (_, i) => {
  const deg = -84 + i * 6; // left half only: 6° ticks from -84° to +84°
  const major = deg % 30 === 0;
  const [x, y] = polar(181, deg);
  return { x, y, major };
});

// four-point spark, the rotating core and the menu glyph
const SPARK = 'M0 -17 Q1.5 -1.5 17 0 Q1.5 1.5 0 17 Q-1.5 1.5 -17 0 Q-1.5 -1.5 0 -17Z';
const BOLTS = [-67.5, -22.5, 22.5, 67.5].map((deg) => polar(184, deg));
const ARC_A = polar(196, -10);
const ARC_B = polar(196, 10);
const READOUT = polar(114, -45);
const ROTATE_MS = 700; // matches the 640ms dial/label transitions in DialNav.css, plus a beat

export default function DialNav() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(-1);
  const lastWheel = useRef(0);

  const step = useCallback((dir) => {
    setActive((a) => {
      const n = Math.max(0, Math.min(SECTIONS.length - 1, a + dir));
      if (n !== a) scrollToSection(SECTIONS[n].id);
      return n;
    });
  }, []);

  // "Go to": while the dial is open, let it rotate to the target first, then close and scroll.
  const goTimer = useRef(0);
  useEffect(() => () => clearTimeout(goTimer.current), []);
  const go = useCallback((i) => {
    clearTimeout(goTimer.current);
    setActive(i);
    const finish = () => { setOpen(false); scrollToSection(SECTIONS[i].id); };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open && !reduce) goTimer.current = setTimeout(finish, ROTATE_MS);
    else finish();
  }, [open]);

  // Touch edge handle: hold, drag vertically to turn the dial (drag down = next), release to go there.
  const drag = useRef(null);
  const edgeDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, from: active, to: active, moved: false, wasOpen: open };
    setOpen(true);
  };
  const edgeMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (Math.abs(dy) > 6) d.moved = true;
    const to = Math.max(0, Math.min(SECTIONS.length - 1, d.from + Math.round(dy / DRAG_PX)));
    if (to !== d.to) { d.to = to; setActive(to); }
  };
  const edgeUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (e.type === 'pointercancel') { setOpen(false); return; }
    if (d.moved) { setOpen(false); scrollToSection(SECTIONS[d.to].id); }
    else setOpen(!d.wasOpen); // plain tap toggles
  };

  // Track the on-screen section while closed.
  useEffect(() => {
    if (open) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) setActive(SECTIONS.findIndex((s) => s.id === e.target.id));
      }),
      { rootMargin: '-45% 0px -45% 0px' }
    );
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [open]);

  // While open, the wheel and arrow keys turn the dial instead of scrolling the page.
  useEffect(() => {
    if (!open) return;
    const onWheel = (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel.current < WHEEL_LOCK || Math.abs(e.deltaY) < 4) return;
      lastWheel.current = now;
      step(Math.sign(e.deltaY));
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, step]);

  return (
    <>
      <header className="dn-bar">
        <a href="#home" className="dn-pill dn-logo" onClick={(e) => { e.preventDefault(); go(0); }}>
          Dhruv<span className="dn-dot">.</span>
        </a>
        <button
          type="button"
          className={`dn-pill dn-menu ${open ? 'is-open' : ''}`}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="dn-sections"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="dn-bars"><span /><span /></span>
          <svg className="dn-tri" viewBox="-12 -12 24 24" width="20" height="20" aria-hidden="true">
            <path d={SPARK} transform="scale(0.62)" />
          </svg>
        </button>
      </header>

      <div
        className={`dn-edge ${open ? 'is-open' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Navigation handle: hold and drag up or down, release to go to the section"
        onPointerDown={edgeDown}
        onPointerMove={edgeMove}
        onPointerUp={edgeUp}
        onPointerCancel={edgeUp}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
      </div>

      <div className={`dn-backdrop ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <nav id="dn-sections" aria-label="Section navigation" className={`dn-labels ${open ? 'is-open' : ''}`} inert={!open}>
        {SECTIONS.map((s, i) => {
          const k = i - active;
          const a = (k * STEP * Math.PI) / 180;
          const hidden = Math.abs(k) > VISIBLE;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`dn-label ${k === 0 ? 'is-active' : ''} ${hovered === i ? 'is-hovered' : ''}`}
              style={{
                right: `${LABEL_R * Math.cos(a) - CENTER_OUT}px`,
                top: `${-LABEL_R * Math.sin(a)}px`,
                transform: `translateY(-50%) rotate(${k * STEP * TILT}deg)`,
                opacity: hidden ? 0 : undefined,
                pointerEvents: hidden ? 'none' : undefined,
              }}
              aria-current={k === 0 ? 'true' : undefined}
              tabIndex={hidden ? -1 : undefined}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(-1)}
              onClick={(e) => { e.preventDefault(); go(i); }}
            >
              {k === 0 && <span className="dn-num">§ {String(i + 1).padStart(2, '0')} · active</span>}
              <span className="dn-text">{s.label}</span>
              {k === 0 && <span className="dn-rule" />}
            </a>
          );
        })}
      </nav>

      <div className={`dn-dial ${open ? 'is-open' : ''}`} aria-hidden="true">
        <svg viewBox="-220 -260 440 520" width="440" height="520">
          <defs>
            <linearGradient id="dn-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--gold-hi)" />
              <stop offset="60%" stopColor="var(--gold)" />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity="0.85" />
            </linearGradient>
            <radialGradient id="dn-halo" cx="0.5" cy="0.5" r="0.55">
              <stop offset="0%" stopColor="var(--paper-raised)" stopOpacity="0.96" />
              <stop offset="60%" stopColor="var(--paper)" stopOpacity="0.88" />
              <stop offset="100%" stopColor="var(--paper)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="dn-well" cx="0.5" cy="0.5" r="0.5">
              <stop offset="70%" stopColor="var(--ink)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--ink)" stopOpacity="0.5" />
            </radialGradient>
            <linearGradient id="dn-bevel" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--paper-raised)" stopOpacity="0.55" />
              <stop offset="50%" stopColor="var(--ink)" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--ink)" stopOpacity="0.45" />
            </linearGradient>
            <clipPath id="dn-left">
              <rect x="-220" y="-260" width="222" height="520" />
            </clipPath>
          </defs>

          <circle r="226" fill="url(#dn-halo)" clipPath="url(#dn-left)" />

          <g className="dn-body" clipPath="url(#dn-left)">
            {/* bezel */}
            <circle r="210" stroke="url(#dn-bevel)" strokeWidth="3" fill="none" />
            <circle r="210" stroke="var(--ink)" strokeWidth="1.1" fill="none" />
            <circle r="192" stroke="var(--hairline)" strokeWidth="0.7" fill="none" />

            {/* tick scale */}
            <g fill="var(--ink)">
              {TICKS.map((t, i) => (
                <circle key={i} cx={fx(t.x)} cy={fx(t.y)} r={t.major ? 1.9 : 0.9} opacity={t.major ? 1 : 0.5} />
              ))}
            </g>

            {/* hex bolts: spin in on open */}
            {BOLTS.map(([x, y], i) => (
              <g key={i} className="dn-bolt" style={{ transformOrigin: `${x}px ${y}px`, transitionDelay: `${120 + i * 60}ms` }}>
                <circle cx={x} cy={y} r="3.4" fill="var(--paper-raised)" stroke="var(--ink)" strokeWidth="0.7" />
                <circle cx={x} cy={y} r="1" fill="var(--ink)" />
              </g>
            ))}

            {/* gold index arc at 9 o'clock: soft glow under a crisp gradient line */}
            <path d={`M ${fx(ARC_A[0])} ${fx(ARC_A[1])} A 196 196 0 0 1 ${fx(ARC_B[0])} ${fx(ARC_B[1])}`}
              stroke="var(--gold)" strokeOpacity="0.32" strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d={`M ${fx(ARC_A[0])} ${fx(ARC_A[1])} A 196 196 0 0 1 ${fx(ARC_B[0])} ${fx(ARC_B[1])}`}
              stroke="url(#dn-gold)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <circle cx="-196" cy="0" r="2.4" fill="var(--gold-hi)" />

            {/* fixed selector reticle; section hexes rotate under it */}
            <circle cx={-ITEM_R} cy="0" r="14" stroke="var(--gold)" strokeWidth="0.9" fill="none" opacity="0.85" />
            <circle cx={-ITEM_R} cy="0" r="2.8" fill="var(--hud)" />

            {/* slow gear ring */}
            <g className="dn-gear">
              <circle r="104" stroke="var(--ink)" strokeWidth="2" strokeDasharray="1 9" strokeLinecap="round" fill="none" opacity="0.6" />
            </g>
            <circle r="92" stroke="var(--ink)" strokeWidth="0.7" fill="none" />
            <circle r="76" stroke="var(--hairline)" strokeWidth="0.6" strokeDasharray="3 3" fill="none" />


            {/* core */}
            <circle r="40" fill="url(#dn-well)" />
            <circle r="36" fill="var(--hud)" opacity="0.18" style={{ filter: 'blur(8px)' }} />
            <g className="dn-core" style={{ transform: `rotate(${active * 90}deg)` }}>
              <path d={SPARK} fill="var(--hud-deep)" stroke="var(--ink)" strokeWidth="1" strokeLinejoin="round" />
              <circle r="2" fill="var(--paper)" />
            </g>
            <text x={READOUT[0]} y={READOUT[1]} className="dn-readout" textAnchor="middle">
              § · {String(active + 1).padStart(2, '0')}
            </text>
          </g>

          {/* section hexes on the item circle; the group turns so the active one sits under the reticle */}
          <g className="dn-items" style={{ transform: `rotate(${-active * STEP}deg)` }}>
            {SECTIONS.map((s, i) => {
              const [x, y] = polar(ITEM_R, i * STEP);
              return (
                <g
                  key={s.id}
                  className={`dn-item ${i === active ? 'is-active' : ''} ${hovered === i ? 'is-hovered' : ''}`}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(-1)}
                  onClick={() => go(i)}
                >
                  <circle cx={x} cy={y} r="30" className="dn-hit" />
                  <g className="dn-item-bolt" style={{ transformOrigin: `${x}px ${y}px`, transitionDelay: `${200 + i * 50}ms` }}>
                    <polygon className="dn-item-hex" points={hexPoints(x, y, 7.5)} />
                    <circle cx={x} cy={y} r={i === active ? 2.2 : 1.6} className="dn-item-dot" />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </>
  );
}
