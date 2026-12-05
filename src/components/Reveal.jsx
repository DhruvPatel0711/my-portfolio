import { useRef } from 'react';
import useInView from './useInView';

// Slides children up each time they scroll into view (see useInView); `delay` staggers siblings.
export default function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const inView = useInView(ref);
  return (
    <Tag ref={ref} className={`px-reveal ${inView ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}
