import Reveal from './Reveal';
import './About.css';

// Short on purpose: one paragraph and the facts that matter (from the latest CV).
const FACTS = [
  ['Studying', 'B.Tech Computer Science, Indus University'],
  ['CGPA', '9.1'],
  ['Based in', 'Ahmedabad, India'],
  ['Focus', 'RAG, model evaluation, agents'],
];

export default function About() {
  return (
    <section id="about" className="ab">
      <Reveal as="h2" className="ab-title">About</Reveal>
      <div className="ab-body">
        <Reveal as="p" className="ab-lead" delay={80}>
          I build machine learning systems and the software around them, so a model ends up as something
          people can actually use. Right now I'm going deeper into retrieval, evaluation and agents,
          and I'm looking for an internship.
        </Reveal>
        <Reveal as="dl" className="ab-facts" delay={160}>
          {FACTS.map(([term, value]) => (
            <div key={term} className="ab-fact"><dt>{term}</dt><dd>{value}</dd></div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
