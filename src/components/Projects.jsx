import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Reveal from './Reveal';
import lawsOfPowerShot from '../../assets/projects/laws-of-power.png';
import auroraShot from '../../assets/projects/aurora-home.webp';
import auroraTour from '../../assets/projects/aurora-tour.mp4';
import ciaraShot from '../../assets/projects/ciara-chat.webp';
import ciaraDemo from '../../assets/projects/ciara-demo.mp4';
import ninaShot from '../../assets/projects/nina-ask.webp';
import ninaDemo from '../../assets/projects/nina-demo.mp4';
import './Projects.css';

const SHOW_SOON = true;

// Featured projects, newest first (reworded).
const FEATURED = [
  {
    name: 'Nina', kind: 'RAG system with memory', year: '2026',
    desc: 'Add your papers and ask questions. Every answer cites the passages it came from, and a click opens the PDF with the words marked. If the papers do not hold the answer, Nina refuses and shows the closest passages. Tell it a fact and it asks before remembering it, with the date and the note it replaced. It runs on your own computer.',
    stat: 'On 173 public benchmark questions about 20 unseen papers, the right section is among the five read passages 90.8% of the time (95% interval 86.0 to 95.4).',
    tags: ['FastAPI', 'SQLite', 'sqlite-vec', 'Ollama', 'Docling', 'React', 'TypeScript'],
    github: 'https://github.com/DhruvPatel0711/Nina',
    image: ninaShot,
    video: ninaDemo,
    ratio: '16 / 9',
  },
  {
    name: 'Ciara', kind: 'Data analysis and reporting agent', year: '2026',
    desc: 'Upload a spreadsheet and Ciara profiles it into a data card, then answers your questions with real statistics and charts. Every figure in an answer is tied to the rows behind it, and reports export as HTML, PDF, Excel or Word. It runs locally, so your data stays on your machine.',
    stat: 'A 63-task gold pack on seeded synthetic data runs inside the test suite, so answers are checked against known results.',
    tags: ['FastAPI', 'LangGraph', 'DuckDB', 'Pandas', 'Plotly', 'React', 'TypeScript'],
    github: 'https://github.com/DhruvPatel0711/Ciara',
    image: ciaraShot,
    video: ciaraDemo,
    ratio: '16 / 9',
  },
  {
    name: 'Aurora', kind: 'AI tutor that draws what it explains', year: '2026',
    desc: 'A tutor that runs on your own computer. It answers from your notes with citations, draws an interactive diagram you can step through, quizzes you one question at a time and brings questions back before you forget them. A LangGraph agent decides when to search, quiz or draw, over pgvector and full text search.',
    stat: 'Every diagram is checked against a schema before you see it, and the build is covered by 145 backend tests, 279 frontend unit tests and 24 browser tests.',
    tags: ['FastAPI', 'LangGraph', 'PostgreSQL', 'pgvector', 'React', 'TypeScript', 'MCP'],
    github: 'https://github.com/DhruvPatel0711/Aurora',
    image: auroraShot,
    video: auroraTour,
    ratio: '16 / 9',
  },
  {
    name: 'Laws of Power RAG', kind: 'Retrieval-augmented Q&A', year: '2026',
    desc: 'Ask a question, get an answer with citations from my own 28-document notes corpus. Local BGE embeddings in a persistent ChromaDB store feed a LangChain LCEL chain that only answers from retrieved evidence, with a fallback LLM if the main API fails. FastAPI backend, Streamlit front.',
    stat: 'Retrieval@10 hits 95.0% on a 60-question benchmark (68.3% at k=1), with failures split into "never retrieved" vs "retrieved but answered wrong".',
    tags: ['Python', 'LangChain LCEL', 'ChromaDB', 'BGE', 'FastAPI', 'Streamlit'],
    github: 'https://github.com/DhruvPatel0711/Notes-Assistant-RAG',
    image: lawsOfPowerShot,
  },
  {
    name: 'LifeSphere', kind: 'Multi-agent health platform', year: '2026',
    desc: 'A healthcare platform run by a team of six AI agents rather than a single chatbot, each one dedicated to a different part of looking after your health.',
    stat: 'Core agents include a Symptom Checker, a Health Trend Analyst and a Report Explainer that turns medical reports into plain language.',
    tags: ['AI Agents', 'LLMs', 'Python', 'Healthcare'],
    github: 'https://github.com/DhruvPatel0711/lifesphere',
  },
  {
    name: 'POS Cafe', kind: 'Hackathon finalist · point of sale', year: '2026',
    desc: 'A point-of-sale built for a real cafe floor and taken to the final round of the Odoo x Indus University Hackathon 2026. It keeps working when the internet drops, and orders appear on the kitchen screen the moment the cashier rings them up.',
    stat: 'Three modules (floor terminal, kitchen display, admin analytics), with PostgreSQL queried directly and no ORM to slow it down.',
    tags: ['Next.js 14', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
    github: 'https://github.com/DhruvPatel0711/POS-Cafe-ctrl-c-ctrl-v',
  },
];

// Case-file panel: header (title, kind, year, link), then summary + outcome beside the media.
function ProjectPanel({ p }) {
  // looping video has no pause control, so reduced-motion users get a still one with controls instead
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Reveal as="article" className="pj-panel" id="pj-panel" role="tabpanel" aria-label={p.name}>
      <header className="pj-head">
        <div>
          <h3 className="pj-title">{p.name}</h3>
          <p className="pj-kind">{p.kind}</p>
        </div>
        <div className="pj-head-side">
          <span className="pj-year">{p.year}</span>
          <a className="pj-link" href={p.github} target="_blank" rel="noreferrer" aria-label={`${p.name} on GitHub`}>
            GitHub <ArrowUpRight size={15} />
          </a>
        </div>
      </header>
      <div className="pj-media">
        {p.video
          ? <video className="pj-shot" style={{ aspectRatio: p.ratio }} src={p.video} poster={p.image} autoPlay={!still} loop={!still} controls={still} muted playsInline preload="metadata" aria-label={`${p.name} walkthrough video`} />
          : p.image
          ? <img className="pj-shot" src={p.image} alt={`${p.name} screenshot`} loading="lazy" />
          : <div className="pj-cover" aria-hidden="true"><span>{p.name}</span></div>}
      </div>
      <div className="pj-body">
        <p className="pj-desc">{p.desc}</p>
        <div className="pj-outcome">
          <p className="pj-outcome-label">Outcome</p>
          <p>{p.stat}</p>
        </div>
      </div>
      <ul className="pj-tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>
    </Reveal>
  );
}

export default function Projects() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(0);
  // a short grace period so a stray pointer exit doesn't snap the island shut
  const hold = (next) => { clearTimeout(closeTimer.current); if (next) setOpen(true); else closeTimer.current = setTimeout(() => setOpen(false), 280); };
  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (active + step + FEATURED.length) % FEATURED.length;
    setActive(next);
    e.currentTarget.children[next].focus();
  };
  return (
    <section id="projects" className="pj">
      <header className="sec-head">
        <Reveal as="h2" className="sec-title">Projects</Reveal>
        <Reveal as="p" className="sec-lede" delay={100}>
          ML systems and full-stack products, each deployed past the notebook stage.
        </Reveal>
      </header>
      {/* one panel at a time keeps the section short; a dynamic island over it picks which:
          collapsed it names the current project, hover, focus or tap grows it into the full list */}
      <div className="pj-stage">
        <div
          className={`pj-island ${open ? 'is-open' : ''}`} role="tablist" aria-label="Projects" onKeyDown={onKey}
          onPointerEnter={(e) => e.pointerType === 'mouse' && hold(true)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && hold(false)}
          onFocus={(e) => e.target.matches(':focus-visible') && setOpen(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        >
          {FEATURED.map((p, i) => (
            <button key={p.name} type="button" role="tab" className="pj-tab" aria-selected={i === active}
              aria-controls="pj-panel" tabIndex={i === active ? 0 : -1}
              onClick={(e) => {
                e.currentTarget.focus();
                if (!open) return setOpen(true);
                setActive(i);
                setOpen(false);
              }}>
              {p.name}
            </button>
          ))}
          <span className="pj-dots" aria-hidden="true">{FEATURED.map((p, i) => <i key={p.name} className={i === active ? 'on' : ''} />)}</span>
        </div>
        <div className="pj-list">
          <ProjectPanel key={FEATURED[active].name} p={FEATURED[active]} />
        </div>
      </div>
      {/* Set SHOW_SOON to false to hide the coming-soon block. */}
      {SHOW_SOON && (
        <Reveal className="pj-soon">
          <span className="pj-soon-badge"><i />Coming soon</span>
          <h3 className="pj-soon-title">Sova</h3>
          <p className="pj-soon-desc">
            My next build: a Windows assistant that runs on your own machine, offline. Say what you need or
            type it, and it finds files, opens apps and browses the web, but shows the exact change and acts only after you click.
          </p>
        </Reveal>
      )}
    </section>
  );
}
