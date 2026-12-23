import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import useInView from './useInView';
import Reveal from './Reveal';
import activity from '../data/contributions.json';
import './About.css';

// the chart is a big canvas component, so it loads after the page instead of with it
const ContributionSkyline = lazy(() => import('./ContributionSkyline'));
import './ContributionSkyline.css';

// Short on purpose: one paragraph and the facts that matter (from the latest CV).
const FACTS = [
  ['Studying', 'B.Tech Computer Science, Indus University'],
  ['CGPA', '9.1'],
  ['Based in', 'Ahmedabad, India'],
  ['Focus', 'RAG, model evaluation, agents'],
];

// Flat grid until it scrolls into view, then it rises into the skyline by itself (and settles again when you leave).
function Activity() {
  const ref = useRef(null);
  const inView = useInView(ref, '0px 0px -25% 0px');
  // phones: just the chart, the stats row has no room
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 640px)').matches);
  useEffect(() => {
    const mq = matchMedia('(max-width: 640px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return (
    <div ref={ref} className="ab-activity">
      <Suspense fallback={null}>
        <ContributionSkyline
          className="sk3d" data={activity.days} endDate={activity.end} palette="mono"
          view={inView ? '3d' : '2d'} showToggle={false} showStats={!narrow} heightScale={1.8} duration={1500} footer={null}
        />
      </Suspense>
    </div>
  );
}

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
      <Activity />
    </section>
  );
}
