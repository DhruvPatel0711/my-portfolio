import { useEffect, useRef } from 'react';
import './Cursor.css';

// Minimal custom cursor: black dot with a white border that follows the pointer, growing into a
// hollow ring over anything clickable. Mouse/trackpad only; touch and reduced motion keep defaults.
const CLICKABLE = 'a, button, [role="button"], .sk-bubble, .xp-track';

export default function Cursor() {
  const ref = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return;
    const el = ref.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('has-cursor');

    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const tick = () => {
      // light easing so it glides; reduced motion snaps straight to the pointer
      const k = reduce ? 1 : 0.35;
      cx += (x - cx) * k; cy += (y - cy) * k;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e) => {
      x = e.clientX; y = e.clientY;
      el.classList.add('is-visible');
      el.classList.toggle('is-hover', !!e.target.closest?.(CLICKABLE));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onDown = () => el.classList.add('is-down');
    const onUp = () => el.classList.remove('is-down');
    const onLeave = () => el.classList.remove('is-visible');

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <div ref={ref} className="cursor" aria-hidden="true"><span /></div>;
}
