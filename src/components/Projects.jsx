import { ArrowUpRight } from 'lucide-react';
import Reveal from './Reveal';
import lawsOfPowerShot from '../../assets/projects/laws-of-power.png';
import './Projects.css';

// Top 3 projects (reworded).
const FEATURED = [
  {
    name: 'Laws of Power RAG', kind: 'Retrieval-augmented Q&A', year: '2026',
    desc: 'Ask a question, get an answer with citations from my own 28-document notes corpus. Local BGE embeddings in a persistent ChromaDB store feed a LangChain LCEL chain that only answers from retrieved evidence, with a fallback LLM if the main API fails. FastAPI backend, Streamlit front.',
    stat: 'Retrieval@10 hits 95.0% on a 60-question benchmark (68.3% at k=1), with failures split into "never retrieved" vs "retrieved but answered wrong".',
    tags: ['Python', 'LangChain LCEL', 'ChromaDB', 'BGE', 'FastAPI', 'Streamlit'],
    github: 'https://github.com/DhruvPatel0711/laws-of-power-rag',
    image: lawsOfPowerShot,
  },
  {
    name: 'LifeSphere', kind: 'Multi-agent health platform', year: '2026',
    desc: 'A healthcare platform run by a team of six AI agents rather than a single chatbot, each one dedicated to a different part of looking after your health.',
    stat: 'Core agents include a Symptom Checker, a Health Trend Analyst and a Report Explainer that turns medical reports into plain language.',
    tags: ['AI Agents', 'LLMs', 'Python', 'Healthcare'],
    github: 'https://github.com/DhruvPatel0711',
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
  return (
    <Reveal as="article" className="pj-panel">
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
        {p.image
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
  return (
    <section id="projects" className="pj">
      <header className="sec-head">
        <Reveal as="h2" className="sec-title">Projects</Reveal>
        <Reveal as="p" className="sec-lede" delay={100}>
          ML systems and full-stack products, each deployed past the notebook stage.
        </Reveal>
      </header>
      <div className="pj-list">
        {FEATURED.map((p) => <ProjectPanel key={p.name} p={p} />)}
      </div>
      <Reveal className="pj-soon">
        <span className="pj-soon-badge"><i />Coming soon</span>
        <h3 className="pj-soon-title">Agentic Learning Tutor</h3>
        <p className="pj-soon-desc">
          My next build: a tutor made of cooperating AI agents that teaches a topic step by step and
          adjusts to how you're doing. In the works now.
        </p>
      </Reveal>
    </section>
  );
}
