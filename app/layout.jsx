import './globals.css';
import cfg from '../lib/config.js';
import { fontUrl } from '../lib/fonts.js';
import SmoothScroll from '../components/SmoothScroll.jsx';
import RouteProgress from '../components/RouteProgress.jsx';

export const metadata = {
  title: {
    default: `${cfg.name} | ${cfg.tag}`,
    template: `%s | ${cfg.name}`,
  },
  description: cfg.hero[1],
  applicationName: cfg.name,
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: cfg.colors.bg,
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={fontUrl(cfg.design)} />
      </head>
      <body>
        <RouteProgress />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
