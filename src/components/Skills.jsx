import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Reveal from './Reveal';
import {
  siPython, siPytorch, siLangchain, siScikitlearn, siReact, siPostgresql, siTensorflow, siNumpy, siPandas,
  siLanggraph, siHuggingface, siOllama, siSpacy, siOpencv, siDocker, siGit, siGithubactions, siVite, siTailwindcss,
  siJavascript, siNodedotjs, siExpress, siMongodb, siMysql, siHtml5, siCss, siC, siCplusplus, siOpenjdk,
  siStreamlit, siFastapi, siFlask, siMlflow, siJupyter, siKaggle, siKeras, siScipy, siPlotly,
  siTypescript, siNextdotjs, siGithub, siPostman,
} from 'simple-icons';
import { FileSearch, Boxes, Database, TreePine, ListOrdered, CodeXml, TreeDeciduous, ChartLine, ChartScatter, Binary, MessageSquareCode, Cloud, Table2 } from 'lucide-react';
import './Skills.css';

// Apple Watch-style app cloud: skills packed in hex rings, bubbles shrink and squeeze toward the
// edge (fisheye). Hovering (or clicking / focusing) a bubble glides the cloud so that bubble sits in
// the center with the rest around it; drag to pan freely. The panel shows the centered skill.
// Order = spiral from the center outward.
const SKILLS = [
  ['Python', siPython, 'ML'],
  ['PyTorch', siPytorch, 'ML'],
  ['LangChain', siLangchain, 'GenAI'],
  ['RAG Pipelines', FileSearch, 'GenAI'],
  ['Scikit-learn', siScikitlearn, 'ML'],
  ['React', siReact, 'Tools'],
  ['PostgreSQL', siPostgresql, 'Tools'],
  ['TensorFlow', siTensorflow, 'ML'],
  ['NumPy', siNumpy, 'ML'],
  ['Pandas', siPandas, 'ML'],
  ['LangGraph', siLanggraph, 'GenAI'],
  ['Hugging Face', siHuggingface, 'GenAI'],
  ['Vector Databases', Boxes, 'GenAI'],
  ['Ollama', siOllama, 'GenAI'],
  ['spaCy', siSpacy, 'GenAI'],
  ['ChromaDB', Database, 'GenAI'],
  ['Pinecone', TreePine, 'GenAI'],
  ['Reranking', ListOrdered, 'GenAI'],
  ['OpenCV', siOpencv, 'ML'],
  ['Docker', siDocker, 'Tools'],
  ['Git', siGit, 'Tools'],
  ['GitHub Actions', siGithubactions, 'Tools'],
  ['VS Code', CodeXml, 'Tools'],
  ['Vite', siVite, 'Tools'],
  ['Tailwind CSS', siTailwindcss, 'Tools'],
  // from the existing portfolio content: deployment, MERN foundation and languages
  ['Streamlit', siStreamlit, 'ML'],
  ['FastAPI', siFastapi, 'Backend'],
  ['Flask', siFlask, 'Backend'],
  ['MLflow', siMlflow, 'ML'],
  ['XGBoost', TreeDeciduous, 'ML'],
  ['Keras', siKeras, 'ML'],
  ['SciPy', siScipy, 'ML'],
  ['Matplotlib', ChartLine, 'ML'],
  ['Plotly', siPlotly, 'ML'],
  ['Jupyter', siJupyter, 'ML'],
  ['Kaggle', siKaggle, 'ML'],
  ['JavaScript', siJavascript, 'Languages'],
  ['Node.js', siNodedotjs, 'Backend'],
  ['Express', siExpress, 'Backend'],
  ['MongoDB', siMongodb, 'Backend'],
  ['MySQL', siMysql, 'Backend'],
  ['HTML5', siHtml5, 'Languages'],
  ['CSS', siCss, 'Languages'],
  ['C', siC, 'Languages'],
  ['C++', siCplusplus, 'Languages'],
  ['Java', siOpenjdk, 'Languages'],
  // added from the latest CV
  ['TypeScript', siTypescript, 'Languages'],
  ['SQL', Table2, 'Languages'],
  ['Seaborn', ChartScatter, 'ML'],
  ['BGE Embeddings', Binary, 'GenAI'],
  ['Prompt Engineering', MessageSquareCode, 'GenAI'],
  ['Next.js', siNextdotjs, 'Backend'],
  ['GitHub', siGithub, 'Tools'],
  ['Postman', siPostman, 'Tools'],
  ['AWS', Cloud, 'Tools'],
].map(([name, icon, group]) => ({ name, icon, group }));

const GAP = 92;        // center-to-center spacing
const BUBBLE = 80;     // base bubble diameter
const REACH = 250;     // fisheye radius: beyond this bubbles squeeze toward the edge

// Brand logos come from simple-icons (single-path SVGs); concepts and brands simple-icons lacks
// (Pinecone, Chroma, VS Code...) use lucide icons. Both draw in currentColor so they stay monochrome.
function SkillIcon({ icon, size }) {
  if (icon.path) {
    return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d={icon.path} /></svg>;
  }
  const Lucide = icon;
  return <Lucide size={size} strokeWidth={1.6} aria-hidden="true" />;
}

// Hex ring spiral in axial coords: center, then ring 1 (6), ring 2 (12), ...
export function spiral(n) {
  const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const out = [[0, 0]];
  for (let k = 1; out.length < n; k++) {
    let q = -k, r = k; // start at direction 4 * k
    for (let side = 0; side < 6; side++) {
      for (let s = 0; s < k; s++) {
        out.push([q, r]);
        q += dirs[side][0]; r += dirs[side][1];
      }
    }
  }
  return out.slice(0, n).map(([q, r]) => [GAP * (q + r / 2), GAP * r * (Math.sqrt(3) / 2)]);
}

// Fisheye placement: far bubbles squeeze toward the rim and shrink.
function place([bx, by], [ox, oy]) {
  const x = bx + ox, y = by + oy;
  const d = Math.hypot(x, y) || 0.0001;
  const squeezed = REACH * Math.tanh(d / REACH);
  const scale = Math.max(0.28, 1 - (squeezed / REACH) ** 2 * 0.72);
  return { x: (x / d) * squeezed, y: (y / d) * squeezed, scale };
}

const GLIDE_MS = 650;
const HOVER_DWELL = 120; // ms the cursor must rest on a bubble before it glides to center
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function Skills() {
  const base = useMemo(() => spiral(SKILLS.length), []);
  const limit = useMemo(() => Math.max(...base.map(([x, y]) => Math.hypot(x, y))), [base]);
  const [focus, setFocus] = useState(0);
  const focusRef = useRef(0);
  const offRef = useRef([0, 0]);
  const bubbleRefs = useRef([]);
  const drag = useRef(null);
  const vel = useRef([0, 0]);
  const raf = useRef(0);
  const hoverTimer = useRef(0);
  const lastMove = useRef(0);   // last real cursor move over the cloud
  const glideEnd = useRef(0);
  const cloudRef = useRef(null);
  const stageRef = useRef(null);
  const kRef = useRef(1);       // layout is authored for ~560px; narrower screens scale the whole stage down
  useEffect(() => {
    const el = cloudRef.current;
    const fit = () => {
      const k = Math.min(1, Math.max(0.5, el.clientWidth / 560));
      kRef.current = k;
      stageRef.current.style.transform = `scale(${k})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Positions are written straight to the DOM each frame; React only re-renders when focus changes.
  const apply = (o) => {
    offRef.current = o;
    base.forEach((b, k) => {
      const el = bubbleRefs.current[k];
      if (!el) return;
      const p = place(b, o);
      el.style.transform = `translate3d(${(p.x - BUBBLE / 2).toFixed(2)}px, ${(p.y - BUBBLE / 2).toFixed(2)}px, 0) scale(${p.scale.toFixed(4)})`;
      el.style.zIndex = Math.round(p.scale * 100);
    });
  };
  useLayoutEffect(() => { apply(offRef.current); }); // keep DOM in sync after any render
  const clampOff = ([x, y]) => {
    const d = Math.hypot(x, y);
    return d > limit ? [(x / d) * limit, (y / d) * limit] : [x, y];
  };
  const nearestTo = (o) => base.reduce((best, [x, y], k) => {
    const [bx, by] = base[best];
    return Math.hypot(x + o[0], y + o[1]) < Math.hypot(bx + o[0], by + o[1]) ? k : best;
  }, 0);
  const setFocused = (i) => { focusRef.current = i; setFocus(i); };

  // glide the cloud so skill i lands in the center: fixed-duration ease-in-out from wherever it is
  const glideTo = (i) => {
    cancelAnimationFrame(raf.current);
    setFocused(i);
    const from = offRef.current;
    const to = [-base[i][0], -base[i][1]];
    if (reduce) { apply(to); return; }
    const start = performance.now();
    glideEnd.current = Infinity;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      const e = easeInOutCubic(t);
      apply([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      if (t < 1) raf.current = requestAnimationFrame(tick);
      else { raf.current = 0; glideEnd.current = performance.now(); }
    };
    raf.current = requestAnimationFrame(tick);
  };

  // inertia after a drag, then the nearest bubble becomes the centered one
  const coast = () => {
    const [vx, vy] = vel.current;
    if (Math.hypot(vx, vy) < 0.2) { raf.current = 0; glideTo(nearestTo(offRef.current)); return; }
    vel.current = [vx * 0.92, vy * 0.92];
    apply(clampOff([offRef.current[0] + vx, offRef.current[1] + vy]));
    raf.current = requestAnimationFrame(coast);
  };
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(hoverTimer.current); }, []);

  const onDown = (e) => {
    clearTimeout(hoverTimer.current);
    drag.current = { x: e.clientX, y: e.clientY, moved: 0, captured: false, id: e.pointerId, el: e.currentTarget };
    vel.current = [0, 0];
  };
  const onMove = (e) => {
    lastMove.current = performance.now();
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy);
    if (d.moved < 5) return; // still a click
    if (!d.captured) { cancelAnimationFrame(raf.current); d.el.setPointerCapture(d.id); d.captured = true; }
    const k = kRef.current; // screen px -> stage px
    vel.current = [dx / k, dy / k];
    apply(clampOff([offRef.current[0] + dx / k, offRef.current[1] + dy / k]));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.captured) raf.current = requestAnimationFrame(reduce ? () => glideTo(nearestTo(offRef.current)) : coast);
  };
  // hover intent: glide only after the cursor rests on a bubble, and never mid-glide or mid-drag,
  // so bubbles sliding under a still cursor (or a quick pass across them) don't chain hops
  const onBubbleEnter = (i) => {
    clearTimeout(hoverTimer.current);
    // a bubble that slid under the cursor mid-glide doesn't count; the cursor has to move onto one
    if (drag.current || raf.current || i === focusRef.current) return;
    hoverTimer.current = setTimeout(() => {
      // skip if the bubble only arrived under a cursor that hasn't moved since the last glide
      if (!drag.current && !raf.current && lastMove.current > glideEnd.current) glideTo(i);
    }, HOVER_DWELL);
  };
  const onBubbleLeave = () => clearTimeout(hoverTimer.current);

  const shown = SKILLS[focus];
  return (
    <section id="skills" className="sk">
      <header className="sec-head">
        <Reveal as="h2" className="sec-title">Skills</Reveal>
      </header>

      <div className="sk-body">
        <Reveal className="sk-cloud-wrap">
          <div
            ref={cloudRef}
            className="sk-cloud"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <div ref={stageRef} className="sk-stage">
            {SKILLS.map((s, i) => {
              const isOn = i === focus;
              return (
                <button
                  key={s.name}
                  type="button"
                  className={`sk-bubble ${isOn ? 'is-on' : ''}`}
                  ref={(el) => { bubbleRefs.current[i] = el; }}
                  style={{ width: BUBBLE, height: BUBBLE }}
                  aria-label={s.name}
                  aria-pressed={isOn}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && onBubbleEnter(i)}
                  onPointerLeave={onBubbleLeave}
                  onClick={() => glideTo(i)}
                  onFocus={() => glideTo(i)}
                >
                  <SkillIcon icon={s.icon} size={34} />
                </button>
              );
            })}
            </div>
          </div>
        </Reveal>

        <Reveal className="sk-panel" delay={120} aria-live="polite">
          <div key={focus} className="sk-panel-body">
          <div className="sk-logo"><SkillIcon icon={shown.icon} size={44} /></div>
          <h3 className="sk-name">{shown.name}</h3>
          <p className="sk-group">{shown.group}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
