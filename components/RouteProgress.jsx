'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

// Slim top progress bar for client-side navigations. Kept separate from a
// route loading.jsx so notFound() can still return a real HTTP 404 status.
export default function RouteProgress() {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPending(false);
  }, [pathname]);

  useEffect(() => {
    let timer;
    const onClick = event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname + url.search === window.location.pathname + window.location.search) return;
      setPending(true);
      clearTimeout(timer);
      timer = setTimeout(() => setPending(false), 8000);
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="route-progress" data-active={pending} aria-hidden={pending ? undefined : 'true'}>
      {pending && <span className="route-progress-bar" />}
      <span className="sr-only" role="status">
        {pending ? 'Loading page…' : ''}
      </span>
    </div>
  );
}
