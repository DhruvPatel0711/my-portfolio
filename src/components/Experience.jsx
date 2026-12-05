import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Reveal from './Reveal';
import './Experience.css';

// From the latest CV (reworded), newest first.
const ITEMS = [
  {
    kind: 'Certifications',
    role: 'AWS Academy ×3 · Kaggle Learn · CS50x',
    org: 'AWS Academy, Kaggle, Harvard / edX',
    place: 'Online',
    badge: 'Certified',
    dates: '2025 to Aug 2026',
    summary: 'Formal coursework alongside the projects, from cloud basics to NLP.',
    points: [
      'AWS Academy Graduate in ML for Natural Language Processing, ML Foundations and Cloud Foundations (Aug 2026).',
      'Kaggle Learn: Intro to ML, Pandas and Data Visualisation (June 2026).',
      "CS50x, Harvard's Introduction to Computer Science (2025).",
    ],
    skills: ['AWS', 'NLP', 'Machine Learning', 'Pandas'],
  },
  {
    kind: 'Hackathon',
    role: 'Final Round, Odoo x Indus University Hackathon 2026',
    org: 'Odoo POS Cafe',
    place: 'Indus University',
    badge: 'Finalist',
    dates: 'Apr 2026',
    summary: 'Made it to the final round with a point-of-sale system for cafes.',
    points: [
      'Works offline and keeps the cashier terminal and the kitchen display in sync in real time.',
      'Talks to PostgreSQL directly, without an ORM, to keep it fast.',
      'Shipped three modules: floor terminal, kitchen display and an admin analytics dashboard.',
    ],
    skills: ['Next.js 14', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
  },
  {
    kind: 'Internship',
    role: 'Full-Stack Development Intern',
    org: 'IITE, Indus University',
    place: 'Ahmedabad',
    dates: 'Dec 2024',
    summary: 'A full-stack program on building and shipping web backends.',
    points: [
      'Designed REST APIs with a modular structure, then deployed them end to end.',
    ],
    skills: ['Node.js', 'Express.js', 'MongoDB', 'REST'],
  },
  {
    kind: 'Internship',
    role: 'AI Intern',
    org: 'IITE, Indus University',
    place: 'Ahmedabad',
    dates: 'Jun 2024',
    summary: 'First hands-on work with language data and language models.',
    points: [
      'Wrote NLP pipelines in Python with NLTK for cleaning, stemming and lemmatising text.',
      'Experimented with plugging LLMs into conversational assistants.',
    ],
    skills: ['Python', 'NLTK', 'NLP', 'LLMs'],
  },
  {
    kind: 'Education',
    role: 'B.Tech in Computer Science Engineering',
    org: 'Indus University',
    place: 'Ahmedabad, Gujarat',
    badge: 'CGPA 9.1',
    dates: 'Graduating Jun 2027',
    summary: 'Computer science degree, steering toward machine learning and data science.',
    points: [
      'Current CGPA of 9.1.',
    ],
    skills: ['Computer Science', 'Machine Learning'],
  },
];

const AUTO_MS = 4000;

// A macOS-style window holding a horizontal timeline. While the cursor is over the window the
// vertical wheel scrolls it sideways (handing back to the page at either end); it also advances
// by itself every few seconds unless hovered, focused or off screen.
export default function Experience() {
  const win = useRef(null);
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const paused = useRef(false);

  const update = () => {
    const el = track.current;
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  };
  const page = (dir) => {
    const el = track.current;
    const step = el.querySelector('.xp-item')?.offsetWidth ?? 340;
    el.scrollBy({ left: dir * (step + 32), behavior: 'smooth' });
  };

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    const w = win.current, el = track.current;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;          // already a sideways gesture
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return; // at an end: page scrolls
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    w.addEventListener('wheel', onWheel, { passive: false });

    let visible = false, id = 0, io = null;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0.4 });
      io.observe(w);
      id = setInterval(() => {
        if (!visible || paused.current) return;
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: 'smooth' });
        else page(1);
      }, AUTO_MS);
    }
    return () => { window.removeEventListener('resize', update); w.removeEventListener('wheel', onWheel); clearInterval(id); io?.disconnect(); };
  }, []);
  const hold = (on) => () => { paused.current = on; };

  return (
    <section id="experience" className="xp">
      <header className="sec-head">
        <Reveal as="h2" className="sec-title">Experience</Reveal>
        <Reveal as="p" className="sec-lede" delay={100}>
          Internships, a hackathon final, certifications and the degree behind the projects.
        </Reveal>
      </header>

      <Reveal>
        <div
          ref={win} className="xp-win"
          onPointerEnter={hold(true)} onPointerLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}
          onTouchStart={hold(true)} onTouchEnd={() => setTimeout(hold(false), 6000)}
        >
          <div className="xp-bar">
            <span className="xp-lights" aria-hidden="true"><i /><i /><i /></span>
            <span className="xp-bar-title">Experience</span>
            <span className="xp-nav">
              <button type="button" onClick={() => page(-1)} disabled={edge.start} aria-label="Previous entries"><ArrowLeft size={15} /></button>
              <button type="button" onClick={() => page(1)} disabled={edge.end} aria-label="Next entries"><ArrowRight size={15} /></button>
            </span>
          </div>
          <ol className="xp-track" ref={track} onScroll={update} tabIndex={0} aria-label="Experience timeline">
            {ITEMS.map((it) => (
              <li key={it.role} className="xp-item">
                <div className="xp-mark" aria-hidden="true"><i /></div>
                <p className="xp-dates">{it.dates}</p>
                <p className="xp-kind">{it.kind}{it.badge ? ` · ${it.badge}` : ''}</p>
                <h3 className="xp-role">{it.role}</h3>
                <p className="xp-org">{it.org} · {it.place}</p>
                <p className="xp-summary">{it.summary}</p>
                <ul className="xp-points">{it.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
                <p className="xp-skills">{it.skills.join(' · ')}</p>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}
