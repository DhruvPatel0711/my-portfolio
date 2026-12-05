import { useEffect, useState } from 'react';
import './Intro.css';

// Load intro: the logo pill sits in the center, then its border grows out to the viewport edges
// while the name fades; the hero slides in underneath (timed in Hero.css) and the frame fades away.
export default function Intro() {
  const [done, setDone] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  // reveals elsewhere wait for the intro (--intro-wait in ui.css) until this flag is set
  useEffect(() => { if (done) document.documentElement.classList.add('intro-done'); }, [done]);
  if (done) return null;
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-frame" onAnimationEnd={(e) => e.animationName === 'intro-out' && setDone(true)}>
        <span className="intro-text">Dhruv<span className="intro-dot">.</span></span>
      </div>
    </div>
  );
}
