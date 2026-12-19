import { useEffect, useState } from 'react';
import HeroStage from './HeroStage';
import ErrorBoundary from './ErrorBoundary';
import avatar from '../../assets/avatar.webp';
import './Hero.css';

// Full-bleed WebGL stage (contour background, avatar, liquid reveal of the real photo) with the
// copy laid over it on the left, after the landonorris.com hero. Timing follows the load intro in Intro.css.
const INTRO_MS = 1150; // hero starts as the intro frame grows

const CHARS = '!<>_/[]{}=+*^?#';
function Scramble({ text }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0, timer = 0;
    const delay = setTimeout(() => {
      timer = setInterval(() => {
        setShown(text.split('').map((c, k) => (k < i || c === ' ' ? c : CHARS[Math.floor(Math.random() * CHARS.length)])).join(''));
        i += 1 / 3;
        if (i >= text.length) { clearInterval(timer); setShown(text); }
      }, 30);
    }, INTRO_MS);
    return () => { clearTimeout(delay); clearInterval(timer); };
  }, [text]);
  return <span>{shown}</span>;
}

// Compact "up next" card at the bottom right, after the next-race card on landonorris.com, for the
// Ciara, a data analysis agent. Diagram: a coordinator node linked to four specialist agents.
const AGENTS = [[14, 14], [86, 14], [14, 66], [86, 66]];

// Hidden until the next project is announced; set SHOW_UP_NEXT to true and edit the text below.
const SHOW_UP_NEXT = false;

function UpNext() {
  return (
    <a className="hero-next hero-in" href="#projects" aria-label="Up next: Ciara, coming soon">
      <span className="hn-label">Up next</span>
      <svg className="hn-diagram" viewBox="0 0 100 80" aria-hidden="true">
        {AGENTS.map(([x, y]) => <line key={`l${x}${y}`} x1="50" y1="40" x2={x} y2={y} />)}
        {AGENTS.map(([x, y], i) => <circle key={`a${x}${y}`} className="hn-agent" cx={x} cy={y} r="5" style={{ animationDelay: `${i * 0.6}s` }} />)}
        <circle className="hn-core" cx="50" cy="40" r="8" />
        <circle className="hn-core-dot" cx="50" cy="40" r="2.6" />
      </svg>
      <span className="hn-title">Ciara</span>
      <span className="hn-sub">An agent that analyses your data and shows its evidence</span>
      <span className="hn-badge"><i />Coming soon</span>
    </a>
  );
}

export default function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero-stage hero-in">
        <ErrorBoundary fallback={<img className="hs-fallback" src={avatar} alt="Illustrated avatar of Dhruv Patel" />}><HeroStage /></ErrorBoundary>
      </div>
      <div className="hero-copy hero-in">
        <p className="hero-greeting">Hey. I'm Dhruv Patel,</p>
        <h1 className="hero-title">
          <Scramble text="AI/ML" />
          <span className="hero-amp shimmer">Engineer</span>
        </h1>
      </div>
      {SHOW_UP_NEXT && <UpNext />}
    </section>
  );
}
