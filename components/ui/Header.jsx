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
  contact: <path d="M6.6 3.5h2.8l1.6 4-2 1.4a12.5 12.5 0 0 0 5.6 5.6l1.4-2 4 1.6v2.8a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" />,
};

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {ICONS[name]}
  </svg>
);

export function activeKey(path) {
  if (!path) return '';
  if (path.startsWith('item')) return 'list';
  return path;
}

export default function Header({ settings, path, count, shop, act, nav }) {
  const active = activeKey(path);
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <AppLink to="" className="logo">
            {settings.name}
          </AppLink>
          <nav className="header-nav" aria-label="Primary">
            {nav.map(([to, label]) => (
              <AppLink key={to} to={to} aria-current={active === to ? 'page' : undefined}>
                {label}
              </AppLink>
            ))}
          </nav>
          <div className="header-actions">
            {shop ? (
              <AppLink
                to={act}
                className="btn btn--primary btn--sm cart-btn"
                aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
                aria-current={path === act ? 'page' : undefined}
              >
                <span className="btn-cart-label">Cart</span>
                <span className="cart-count" data-empty={count === 0} aria-hidden="true">
                  {count}
                </span>
              </AppLink>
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
