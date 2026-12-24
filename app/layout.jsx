import './globals.css';
import cfg from '../lib/config.js';
import { fontUrl } from '../lib/fonts.js';
export const metadata = { title: cfg.name + ' | ' + cfg.tag, description: cfg.hero[1] };
export const viewport = { width:'device-width', initialScale:1, viewportFit:'cover' };
export default function Layout({ children }) {
  return (<html lang="en"><head><link rel="stylesheet" href={fontUrl(cfg.design)} /></head><body>{children}</body></html>);
}
