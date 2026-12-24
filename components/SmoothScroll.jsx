'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';

function ScrollManager() {
  const pathname = usePathname();
  const lenis = useLenis();

  // Route changes reset scroll position immediately (no smooth animation back
  // to the top, which feels broken on navigation).
  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname, lenis]);

  // Smooth-scroll in-page anchors and move keyboard focus to the target.
  useEffect(() => {
    const onClick = event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const id = decodeURIComponent(hash.slice(1));
      const el = document.getElementById(id);
      if (!el) return;
      event.preventDefault();
      if (el.id !== 'main' && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      if (lenis) {
        if (el.id === 'main') lenis.scrollTo(0, { duration: 0.6 });
        else lenis.scrollTo(el, { offset: -84, duration: 0.9 });
      } else {
        if (el.id === 'main') window.scrollTo(0, 0);
        else el.scrollIntoView({ block: 'start' });
      }
      if (window.history?.replaceState) window.history.replaceState(null, '', hash);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [lenis]);

  return null;
}

export default function SmoothScroll({ children }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  // Users who ask for reduced motion get native scrolling only.
  if (reduced) return <>{children}</>;

  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        duration: 1.05,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.4,
      }}
    >
      <ScrollManager />
      {children}
    </ReactLenis>
  );
}
