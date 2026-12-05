import { useEffect, useRef } from 'react';
import './GridBackground.css';

// Fixed line grid. White expands from the center on load and fades out before the corners;
// the lines glow around the cursor.
export default function GridBackground() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let raf = 0, x = 0, y = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
    };
    const onMove = (e) => {
      x = e.clientX; y = e.clientY;
      el.style.setProperty('--glow', '1');
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => el.style.setProperty('--glow', '0');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  return <div ref={ref} className="grid-bg" aria-hidden="true" />;
}
