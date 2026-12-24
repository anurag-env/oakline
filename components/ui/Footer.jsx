import AppLink from './AppLink.jsx';

export default function Footer({ settings, nav }) {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-brand">{settings.name}</div>
        <p className="footer-tagline">{settings.tagline}</p>
        <nav className="footer-nav" aria-label="Footer">
          {nav.map(([to, label]) => (
            <AppLink key={to} to={to}>
              {label}
            </AppLink>
          ))}
        </nav>
        <small>
          © {new Date().getFullYear()} {settings.name}
          {settings.note ? ` · ${settings.note}` : ''}
        </small>
      </div>
    </footer>
  );
}
