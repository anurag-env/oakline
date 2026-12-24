'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import AppLink from './AppLink.jsx';

const ICONS = {
  home: <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.4" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 10.5v6M12 7.5v.01" />
    </>
  ),
  contact: (
    <path d="M6.6 3.5h2.8l1.6 4-2 1.4a12.5 12.5 0 0 0 5.6 5.6l1.4-2 4 1.6v2.8a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" />
  ),
};

const Icon = ({ name }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {ICONS[name]}
  </svg>
);

const CartIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 4h2.2l2.1 10.4a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.2L20 8H6.2" />
    <circle cx="9.5" cy="19.3" r="1.4" />
    <circle cx="17.3" cy="19.3" r="1.4" />
  </svg>
);

export function activeKey(path) {
  if (!path) return '';
  if (path.startsWith('item')) return 'list';
  return path;
}

let lastIndicator = { left: 0, width: 0, ready: false, animate: false };

function BrandRows({ name }) {
  const words = String(name || '').trim().split(/\s+/);
  const first = words[0] || name || '';
  const rest = words.slice(1).join(' ');
  return (
    <span className="logo-text" aria-hidden="true">
      <span>{first}</span>
      {rest ? <span>{rest}</span> : null}
    </span>
  );
}

export default function Header({ settings, path, count, shop, act, nav }) {
  const active = activeKey(path);
  const navRef = useRef(null);
  const [indicator, setIndicatorState] = useState(() =>
    typeof window !== 'undefined' && lastIndicator.ready
      ? { ...lastIndicator, animate: true }
      : { left: 0, width: 0, ready: false, animate: false }
  );
  const setIndicator = updater =>
    setIndicatorState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      lastIndicator = next;
      return next;
    });

  // Measure the active link and slide the underline bar to its position.
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const measure = () => {
      const link = el.querySelector(`a[data-nav="${active}"]`);
      if (!link) {
        setIndicator(prev => (prev.ready || prev.width ? { left: 0, width: 0, ready: false, animate: false } : prev));
        return;
      }
      const cr = el.getBoundingClientRect();
      const lr = link.getBoundingClientRect();
      if (!(lr.width > 0)) {
        setIndicator(prev => (prev.ready || prev.width ? { left: 0, width: 0, ready: false, animate: false } : prev));
        return;
      }
      const left = lr.left - cr.left;
      const width = lr.width;
      setIndicator(prev =>
        prev.ready && prev.left === left && prev.width === width
          ? prev
          : { left, width, ready: true, animate: prev.ready ? prev.animate : false }
      );
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    document.fonts?.ready?.then(measure).catch(() => {});
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [active]);

  // Enable the slide transition only after the initial position is placed.
  useEffect(() => {
    if (indicator.ready && !indicator.animate) {
      const id = requestAnimationFrame(() => setIndicator(p => ({ ...p, animate: true })));
      return () => cancelAnimationFrame(id);
    }
  }, [indicator.ready, indicator.animate]);

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <AppLink to="" className="logo" aria-label={`${settings.name} — home`}>
            <img
              className="logo-mark"
              src="/oakline-logo-ink.png"
              alt=""
              width="43"
              height="46"
              fetchPriority="high"
            />
            <BrandRows name={settings.name} />
          </AppLink>
          <nav
            ref={navRef}
            className="header-nav"
            aria-label="Primary"
            data-ready={indicator.ready ? 'true' : 'false'}
          >
            {nav.map(([to, label]) => (
              <AppLink
                key={to}
                to={to}
                data-nav={to}
                aria-current={active === to ? 'page' : undefined}
              >
                <span className="nav-label">{label}</span>
              </AppLink>
            ))}
            <span
              className={`nav-indicator${indicator.animate ? ' is-animating' : ''}`}
              aria-hidden="true"
              style={{ left: indicator.left, width: indicator.width }}
            />
          </nav>
          <div className="header-actions">
            {shop ? (
              <span className="cart-wrap">
                <AppLink
                  to={act}
                  className="btn btn--secondary cart-btn"
                  aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
                  aria-current={path === act ? 'page' : undefined}
                >
                  <CartIcon />
                </AppLink>
                <span className="cart-badge" aria-hidden="true">
                  {count}
                </span>
              </span>
            ) : (
              <AppLink
                to={act}
                className="btn btn--primary btn--sm"
                aria-current={path === act ? 'page' : undefined}
              >
                Book now
              </AppLink>
            )}
          </div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Primary mobile">
        {nav.map(([to, label]) => (
          <AppLink key={to} to={to} aria-current={active === to ? 'page' : undefined}>
            <Icon name={to === '' ? 'home' : to === 'list' ? 'grid' : to === 'about' ? 'about' : 'contact'} />
            {label}
          </AppLink>
        ))}
      </nav>
    </>
  );
}
