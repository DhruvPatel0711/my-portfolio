import { useEffect, useState } from 'react';

// Replaying in-view flag. Turns on when the element reaches the active zone (a bit above the bottom
// edge) and turns off only once it has fully left the screen, so scrolling back (or jumping here from
// the nav) plays the entrance again without anything vanishing while still visible.
export default function useInView(ref, enterMargin = '0px 0px -12% 0px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const enter = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { rootMargin: enterMargin });
    const leave = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setInView(false); });
    enter.observe(el);
    leave.observe(el);
    return () => { enter.disconnect(); leave.disconnect(); };
  }, [ref, enterMargin]);
  return inView;
}
