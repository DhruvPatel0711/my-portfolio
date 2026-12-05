import { useState } from 'react';
import { siGithub, siWhatsapp } from 'simple-icons';
import { ArrowUpRight, Copy, Check, FileText } from 'lucide-react';
import LiquidChrome from './LiquidChrome';
import ErrorBoundary from './ErrorBoundary';
import Reveal from './Reveal';
import './Footer.css';

// Contact footer over the LiquidChrome backdrop: statement + email on the left, link rows on the right.
const EMAIL = 'dhruv11072005@gmail.com';
// LinkedIn glyph from the previous portfolio's assets/linkedin.svg (simple-icons has no LinkedIn).
const LINKEDIN_PATH = 'M21.06 48.73h18.11V107H21.06zm9.06-29a10.5 10.5 0 11-10.5 10.49 10.5 10.5 0 0110.5-10.49M50.53 48.73h17.36v8h.24c2.42-4.58 8.32-9.41 17.13-9.41C103.6 47.28 107 59.35 107 75v32H88.89V78.65c0-6.75-.12-15.44-9.41-15.44s-10.87 7.36-10.87 15V107H50.53z';

const Brand = ({ path, box = 24 }) => (
  <svg viewBox={`0 0 ${box} ${box}`} width="20" height="20" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
);

const LINKS = [
  { label: 'LinkedIn', handle: 'in/dhruvpatel0711', href: 'https://linkedin.com/in/dhruvpatel0711', icon: <Brand path={LINKEDIN_PATH} box={128} /> },
  { label: 'GitHub', handle: '@dhruvpatel0711', href: 'https://github.com/dhruvpatel0711', icon: <Brand path={siGithub.path} /> },
  { label: 'WhatsApp', handle: 'Message me', href: 'https://wa.me/919537422869', icon: <Brand path={siWhatsapp.path} /> },
  { label: 'Resume', handle: 'PDF, latest', href: '/latest_cv.pdf', icon: <FileText size={20} strokeWidth={1.8} /> },
];

export default function Footer() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked: the address is still a mailto link */ }
  };

  return (
    <footer id="contact" className="ft">
      <div className="ft-chrome" aria-hidden="true">
        <ErrorBoundary><LiquidChrome color="#ffffff" speed={0.15} amplitude={0.3} roughness={0.4} rippleStrength={0.8} /></ErrorBoundary>
      </div>

      <div className="ft-inner">
        <Reveal className="ft-left">
          <span className="ft-avail"><i />Open to internships</span>
          <h2 className="ft-statement">Building something with data? I'd like to help.</h2>
          <div className="ft-email">
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <button type="button" onClick={copy} aria-label={copied ? 'Email copied' : 'Copy email address'}>
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <p className="ft-where">Based in Ahmedabad, India</p>
        </Reveal>

        <Reveal as="ul" className="ft-links" delay={120}>
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noreferrer">
                <span className="ft-ico">{l.icon}</span>
                <span className="ft-txt"><strong>{l.label}</strong><em>{l.handle}</em></span>
                <ArrowUpRight className="ft-go" size={20} />
              </a>
            </li>
          ))}
        </Reveal>
      </div>
    </footer>
  );
}
