import cfg from './config.js';
export function seed() {
  return {
    settings: { name:cfg.name, tagline:cfg.tag, heroTitle:cfg.hero[0], heroSub:cfg.hero[1], cta:cfg.hero[2], about:cfg.about,
      marquee:cfg.marquee, phone:'', whatsapp:'', email:'', address:'', accent:cfg.colors.accent },
    items: cfg.items.map(x => ({ ...x })),
    reviews: [],
    images: {},
  };
}
const str = (v, n=2000) => String(v ?? '').slice(0, n);
// Keep only known fields with safe types before anything reaches the database.
export function clean(c) {
  const base = seed(), s = {};
  for (const k of Object.keys(base.settings)) s[k] = str(c?.settings?.[k] ?? base.settings[k]);
  if (!/^#[0-9a-fA-F]{6}$/.test(s.accent)) s.accent = base.settings.accent;
  const items = (Array.isArray(c?.items) ? c.items : []).slice(0, 200).map((x, i) => ({
    id: str(x.id, 40).replace(/[^a-z0-9-]/gi, '') || 'item' + i, name: str(x.name, 120), cat: str(x.cat, 60),
    price: Math.max(0, Number(x.price) || 0), desc: str(x.desc, 1500) }));
  const reviews = (Array.isArray(c?.reviews) ? c.reviews : []).slice(0, 50).map(r => ({ name: str(r.name, 80), text: str(r.text, 600) }));
  const images = {};
  for (const [k, v] of Object.entries(c?.images || {}))
    if (/^[a-z0-9-]{1,60}$/i.test(k) && /^\/api\/img\/[a-f0-9]{24}$/.test(v)) images[k] = v;
  return { settings: s, items, reviews, images };
}
