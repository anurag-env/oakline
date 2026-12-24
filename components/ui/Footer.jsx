import AppLink from './AppLink.jsx';
import Button from './Button.jsx';
import { FOOTER_HELP, FOOTER_LEGAL } from '../../lib/pages.js';

function BrandRows({ name }) {
  const words = String(name || '').trim().split(/\s+/);
  const first = words[0] || name || '';
  const rest = words.slice(1).join(' ');
  return (
    <span className="footer-brand-name" aria-hidden="true">
      <span>{first}</span>
      {rest ? <span>{rest}</span> : null}
    </span>
  );
}

export default function Footer({ settings, nav }) {
  const contact = [
    settings.phone && ['Phone', settings.phone, 'tel:'],
    settings.email && ['Email', settings.email, 'mailto:'],
    settings.address && ['Address', settings.address],
  ].filter(Boolean);

  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand-col">
            <AppLink to="" className="footer-brand" aria-label={`${settings.name} — home`}>
              <img className="footer-logo" src="/oakline-logo-light.png" alt="" width="57" height="62" loading="lazy" />
              <BrandRows name={settings.name} />
            </AppLink>
            <p className="footer-tagline">{settings.tagline}</p>
            <div className="footer-brand-cta">
              <Button to="list" size="sm">
                Browse furniture
              </Button>
            </div>
            {contact.length > 0 && (
              <div className="footer-contact">
                {contact.map(([label, value, protocol]) => (
                  <span key={label}>
                    {label}: {protocol ? <AppLink href={protocol + value}>{value}</AppLink> : value}
                  </span>
                ))}
              </div>
            )}
          </div>

          <nav className="footer-col" aria-label="Footer">
            <h2 className="footer-heading">Explore</h2>
            <div className="footer-links">
              {nav.map(([to, label]) => (
                <AppLink key={to} to={to}>
                  {label}
                </AppLink>
              ))}
            </div>
          </nav>

          <nav className="footer-col" aria-label="Help">
            <h2 className="footer-heading">Help</h2>
            <div className="footer-links">
              {FOOTER_HELP.map(([to, label]) => (
                <AppLink key={to} to={to}>
                  {label}
                </AppLink>
              ))}
            </div>
          </nav>

          <nav className="footer-col" aria-label="Legal">
            <h2 className="footer-heading">Legal</h2>
            <div className="footer-links">
              {FOOTER_LEGAL.map(([to, label]) => (
                <AppLink key={to} to={to}>
                  {label}
                </AppLink>
              ))}
            </div>
          </nav>
        </div>

        <div className="footer-bottom">
          <small>
            © {new Date().getFullYear()} {settings.name}
            {settings.note ? ` · ${settings.note}` : ''}
          </small>
          <a href="#main" className="footer-top-link">
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
