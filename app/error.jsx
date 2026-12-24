'use client';
import AppLink from '../components/ui/AppLink.jsx';
import Button from '../components/ui/Button.jsx';
import cfg from '../lib/config.js';
import { onColor } from '../lib/format.js';

export default function Error({ reset }) {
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
      <main id="main" className="simple-page" tabIndex={-1}>
        <div>
          <p className="eyebrow">{cfg.tag}</p>
          <h1>Something went wrong</h1>
          <p>This page couldn’t load. Try again, or head back home.</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button onClick={() => reset()}>Try again</Button>
            <AppLink to="" className="btn btn--secondary">
              Back to home
            </AppLink>
          </div>
        </div>
      </main>
    </div>
  );
}
