import AppLink from '../components/ui/AppLink.jsx';
import Button from '../components/ui/Button.jsx';
import Header from '../components/ui/Header.jsx';
import Footer from '../components/ui/Footer.jsx';
import cfg from '../lib/config.js';
import { onColor } from '../lib/format.js';

export default function NotFound() {
  const settings = {
    name: cfg.name,
    tagline: cfg.tag,
    note: cfg.note,
    accent: cfg.colors.accent,
  };
  const nav = [
    ['', 'Home'],
    ['list', cfg.kind === 'shop' ? 'Shop' : 'Services'],
    ['about', 'About'],
    ['contact', 'Contact'],
  ];
  const act = cfg.kind === 'shop' ? 'cart' : 'book';
  return (
    <div
      className="site"
      style={{
        '--bg': cfg.colors.bg,
        '--surface': cfg.colors.card,
        '--ink': cfg.colors.ink,
        '--accent': cfg.colors.accent,
        '--on': onColor(cfg.colors.accent),
        '--t0': cfg.colors.tint[0],
        '--t1': cfg.colors.tint[1],
        '--t2': cfg.colors.tint[2],
        '--t3': cfg.colors.tint[3],
        '--font-display': `'${cfg.design.font}', Georgia, serif`,
        '--font-body': `'${cfg.design.body}', system-ui, sans-serif`,
      }}
    >
      <Header settings={settings} path="404" count={0} shop={cfg.kind === 'shop'} act={act} nav={nav} />
      <main id="main" className="simple-page" tabIndex={-1}>
        <div>
          <p className="eyebrow">{settings.tagline}</p>
          <h1>Page not found</h1>
          <p>That page doesn’t exist or has moved.</p>
          <Button to="">Back to home</Button>
        </div>
      </main>
      <Footer settings={settings} nav={nav} />
    </div>
  );
}
