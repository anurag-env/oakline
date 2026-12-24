import { useEffect, useState } from 'react';
import { slots } from '../lib/slots.js';
import Art from './Art.jsx';
import { weight } from '../lib/fonts.js';
const money = n => n ? '₹' + Number(n).toLocaleString('en-IN') : 'On request';

export default function Site({ cfg, content, path, go, href, send }) {
  const { settings:s, items, reviews, images } = content;
  const shop = cfg.kind === 'shop', listName = shop ? 'Shop' : 'Services', act = shop ? 'cart' : 'book';
  const all = Object.fromEntries(slots(cfg.look, cfg.kind, items).map(x => [x.key, x]));
  const [cart, setCart] = useState({}), [ready, setReady] = useState(false), [menu, setMenu] = useState(false);
  const [pick, setPick] = useState(0), [cat, setCat] = useState('All'), [toast, setToast] = useState('');
  const key = 'cart-' + cfg.id;
  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem(key)) || {}); } catch {} setReady(true); }, [key]);
  useEffect(() => { if (ready) try { localStorage.setItem(key, JSON.stringify(cart)); } catch {} }, [cart, ready]);
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [path]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin:'0px 0px -8% 0px' });
    const t = setTimeout(() => document.querySelectorAll('.reveal:not(.in)').forEach(el => { if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('wait'); io.observe(el); } }), 30);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [path, cfg.id]);

  const A = ({ to, children, ...p }) => <a href={href(to)} {...p} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(to); }}>{children}</a>;
  const Img = ({ k, className = '', bare }) => { const x = all[k];
    const n = k.startsWith('item-') ? items.findIndex(i => 'item-' + i.id === k) : ['hero','about','wide','gallery1','gallery2','gallery3','gallery4'].indexOf(k);
    return images[k] ? <img className={'img ' + className} src={images[k]} alt={x?.label || ''} style={{ aspectRatio:`${x?.w}/${x?.h}` }} />
      : <div className={'img ' + (bare ? 'bare ' : '') + className} style={{ aspectRatio:`${x?.w}/${x?.h}` }}><Art cfg={cfg} n={Math.max(0, n)} bare={bare} label={x?.label} /></div>; };
  const tint = i => cfg.colors.tint[((i % 4) + 4) % 4];
  const add = (id, n = 1) => { setCart(c => ({ ...c, [id]:Math.max(0, Math.min(99, (c[id] || 0) + n)) })); if (n > 0) setToast('Added to cart'); };
  const lines = items.filter(x => cart[x.id] > 0).map(x => ({ ...x, qty:cart[x.id] }));
  const count = lines.reduce((t, l) => t + l.qty, 0), total = lines.reduce((t, l) => t + l.qty*l.price, 0);

  const Card = ({ it }) => { const i = items.indexOf(it); return (<article className="card" style={{ '--t':tint(i) }}>
    <A to={'item/' + it.id} className="card-img"><Img k={'item-' + it.id} /></A>
    <div className="card-body"><small>{it.cat}</small><h3><A to={'item/' + it.id}>{it.name}</A></h3>
      <div className="row"><b>{money(it.price)}</b>{shop && it.price > 0
        ? <button className="pill" onClick={() => add(it.id)}>Add +</button> : <A to={'item/' + it.id} className="pill">View</A>}</div></div></article>); };

  const d = cfg.design, n = Math.max(1, items.length), at = pick % n, heroItem = items[at];
  const Buttons = () => <div className="btns"><A to="list" className="btn">{s.cta}</A><A to="contact" className="btn line">Contact us</A></div>;
  const Copy = () => <><em>{s.tagline}</em><h1>{s.heroTitle}</h1><p>{s.heroSub}</p><Buttons /></>;
  const photo = k => images[k] ? k : null;
  const HeroArt = ({ i = 0, bare = true }) => images.hero && i === 0 ? <Img k="hero" /> : <div className="solo"><Art cfg={cfg} n={i} bare={bare} label={s.name} /></div>;
  const Switch = () => <div className="switcher"><button aria-label="Previous" onClick={() => setPick(at + n - 1)}>←</button>
    <A to={'item/' + heroItem?.id}><b>{heroItem?.name}</b><span>{money(heroItem?.price)}</span></A><button aria-label="Next" onClick={() => setPick(at + 1)}>→</button></div>;
  const heroes = {
    flip: <section className="hero h-flip" style={{ background:tint(at) }}><div className="burst" aria-hidden="true" /><h1>{s.heroTitle}</h1>
      <div className="stage">{[1,2,3].map(i => <span key={i} className={'bit b' + i} style={{ background:tint(at + i) }} />)}<div className="tilt" key={at}><HeroArt i={at} /></div></div>
      {heroItem && <Switch />}<p>{s.heroSub}</p><Buttons /></section>,
    repeat: <section className="hero h-repeat"><div className="words" aria-hidden="true">{[0,1,2,3,4].map(i => <span key={i}>{heroItem?.name || s.name}</span>)}</div>
      <div className="stage"><div className="tilt" key={at}><HeroArt i={at} /></div></div><h1>{s.heroTitle}</h1>{heroItem && <Switch />}<Buttons /></section>,
    badge: <section className="hero h-badge"><span className="tag">✺ {s.tagline}</span><h1>{s.heroTitle}</h1><div className="band" aria-hidden="true">{(s.marquee.replace(/\|/g, ' ✺ ') + ' ✺ ').repeat(3)}</div>
      <div className="stage"><HeroArt /><span className="sticker">{words0(cfg.points[0][0])}</span></div><p>{s.heroSub}</p><Buttons /></section>,
    block: <section className="hero h-block"><div className="copy"><Copy /></div><div className="stage" style={{ background:tint(0) }}><HeroArt /></div><div className="stripe" aria-hidden="true">{(s.tagline + ' — ').repeat(8)}</div></section>,
    split: <section className="hero h-split"><h1>{s.heroTitle}</h1><div className="stage"><HeroArt /></div><p>{s.heroSub}</p><Buttons /></section>,
    arches: <section className="hero h-arches"><div className="pair"><div style={{ background:tint(0) }}><HeroArt /></div><div style={{ background:cfg.colors.accent }}><HeroArt i={1} /></div></div><Copy /></section>,
    scene: <section className="hero h-scene">{photo('hero') ? <Img k="hero" /> : <div className="sky" aria-hidden="true"><i /><i /><i /><HeroArt i={2} /></div>}<div className="over"><h1>{s.heroTitle}</h1><p>{s.heroSub}</p><Buttons /></div></section>,
    giant: <section className="hero h-giant"><div className="stage"><HeroArt /></div><h1>{s.heroTitle}</h1><div className="foot-row"><p>{s.heroSub}</p><Buttons /></div></section>,
    orbit: <section className="hero h-orbit"><div className="ring" aria-hidden="true"><div className="core"><HeroArt /></div>{[0,1,2,3,4,5,6,7].map(i => <span key={i} style={{ '--i':i }}><b><Art cfg={cfg} n={i} /></b></span>)}</div><Copy /></section>,
    quote: <section className="hero h-quote"><small>{s.name} · {s.tagline}</small><span className="mark" aria-hidden="true">”</span><h1>{s.heroTitle}. {s.heroSub}</h1><div className="stage" style={{ background:tint(0) }}><HeroArt /></div><Buttons /></section>,
    agents: <section className="hero h-agents"><h1>{s.heroTitle.split(' ').map((w, i) => <span key={i}>{w}{i === 1 && <span className="inl"><Art cfg={cfg} bare /></span>} </span>)}</h1><p>{s.heroSub}</p><Buttons />
      <div className="march" aria-hidden="true"><div>{[0,1].map(r => [0,1,2,3,4,5].map(i => <span key={r + '-' + i}><Art cfg={cfg} n={i} /></span>))}</div></div></section>,
    dash: <section className="hero h-dash"><Copy /><div className="window"><div className="dots"><i /><i /><i /></div><div className="panes">{photo('hero') ? <Img k="hero" /> : <><aside>{items.map(x => <A key={x.id} to={'item/' + x.id}>{x.name}</A>)}</aside><div>{items.slice(0, 3).map((x, i) => <div className="stat-card" key={x.id} style={{ background:tint(i) }}><span>{x.cat}</span><b>{money(x.price)}</b></div>)}<div className="bars">{[40,65,50,80,58,92,74].map((h, i) => <i key={i} style={{ height:h + '%' }} />)}</div></div></>}</div></div></section>,
  };

  const words = s.marquee.split('|').filter(Boolean);
  const Ribbon = () => <div className="ribbon" aria-hidden="true"><div>{[0,1,2,3].map(k => <span key={k}>{words.map(w => <i key={w}>{w} ✦</i>)}</span>)}</div></div>;
  const Gallery = () => <section className="wrap reveal"><h2>Gallery</h2><div className="gallery">{[1,2,3,4].map(i => <Img key={i} k={'gallery' + i} />)}</div></section>;
  const Faq = () => <section className="wrap faq reveal"><h2>Questions</h2>{cfg.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>;
  const Points = () => <section className="wrap points reveal">{cfg.points.map(([t, x], i) => <div key={t} style={{ background:tint(i) }}><strong>0{i+1}</strong><h3>{t}</h3><p>{x}</p></div>)}</section>;
  const Cards = ({ list }) => <div className={'grid c-' + d.cards}>{list.map(it => <Card key={it.id} it={it} />)}</div>;
  const sections = {
    ribbon: <Ribbon />,
    cards: <section className="wrap reveal"><div className="head"><h2>{shop ? 'Best picks' : 'What we do'}</h2><A to="list">View all →</A></div><Cards list={items.slice(0, 4)} /></section>,
    points: <Points />,
    story: <section className="wrap split reveal"><Img k="about" /><div><h2>Our story</h2><p>{s.about}</p><A to="about" className="btn">Read more</A></div></section>,
    statement: <section className="statement reveal"><p>{s.about}</p><A to="about" className="btn line">About us</A></section>,
    stat: <section className="bignum reveal" style={{ background:tint(2) }}><strong>{items.length}</strong><h2>{shop ? 'products to choose from' : 'ways we can help'}</h2><p>{cfg.points[0][1]}</p></section>,
    wave: <div className="wave" aria-hidden="true"><svg viewBox="0 0 1200 160" preserveAspectRatio="none"><path id={'w' + cfg.id} d="M0 110C200 0 400 0 600 80S1000 170 1200 50" fill="none" stroke={s.accent} strokeWidth="66" /><text fill={onColor(s.accent)} fontSize="30" dy="10"><textPath href={'#w' + cfg.id}>{(words.join(' • ') + ' • ').repeat(3)}</textPath></text></svg></div>,
    gallery: <Gallery />,
    strip: <section className="filmstrip reveal" aria-label="Gallery"><div>{[1,2,3,4,1,2,3,4].map((i, k) => <Img key={k} k={'gallery' + i} />)}</div></section>,
    steps: <section className="wrap reveal"><h2>How it works</h2><ol className="steps">{cfg.steps.map(([t, x]) => <li key={t}><h3>{t}</h3><p>{x}</p></li>)}</ol></section>,
    faq: <Faq />,
  };
  const Reviews = () => reviews.length > 0 && <section className="wrap"><h2>Customer reviews</h2><div className="points">{reviews.map((r, i) => <div key={i} style={{ background:tint(i) }}><p>“{r.text}”</p><h3>{r.name}</h3></div>)}</div></section>;

  let body;
  const [p, id] = path.split('/');
  if (!p) body = <>{heroes[d.hero]}{d.sections.map(k => <div key={k}>{sections[k]}</div>)}<Reviews /></>;
  else if (p === 'list') { const cats = ['All', ...new Set(items.map(x => x.cat))];
    body = <section className="wrap page"><h1>{listName}</h1>
      <div className="chips">{cats.map(c => <button key={c} className={c===cat?'on':''} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className={'grid c-' + d.cards}>{items.filter(x => cat === 'All' || x.cat === cat || !cats.includes(cat)).map(it => <Card key={it.id} it={it} />)}</div></section>; }
  else if (p === 'item') { const it = items.find(x => x.id === id); body = !it ? <section className="wrap page"><h1>Not found</h1></section> : <>
    <section className="wrap split page"><div className="detail-img" style={{ background:tint(items.indexOf(it)) }}><Img k={'item-' + it.id} /></div>
      <div><small>{it.cat}</small><h1>{it.name}</h1><p className="price">{money(it.price)}</p><p>{it.desc}</p>
        <div className="btns">{shop && it.price > 0 ? <><button className="btn" onClick={() => add(it.id)}>Add to cart</button><A to="cart" className="btn line">Go to cart</A></>
          : <A to={shop ? 'contact' : 'book'} className="btn">{shop ? 'Ask for price' : 'Book or enquire'}</A>}</div>
        {cfg.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <section className="wrap"><h2>You may also like</h2><div className="grid">{items.filter(x => x.id !== it.id).slice(0, 4).map(x => <Card key={x.id} it={x} />)}</div></section></>; }
  else if (p === 'cart') body = <section className="wrap page two"><div><h1>Your cart</h1>
      {!lines.length && <><p>Your cart is empty.</p><A to="list" className="btn">Start shopping</A></>}
      {lines.map(l => <div className="line-item" key={l.id}><Img k={'item-' + l.id} /><div><b>{l.name}</b><small>{money(l.price)}</small></div>
        <div className="qty"><button aria-label="Less" onClick={() => add(l.id, -1)}>−</button><span>{l.qty}</span><button aria-label="More" onClick={() => add(l.id, 1)}>+</button></div></div>)}
      {lines.length > 0 && <p className="price">Total {money(total)}</p>}</div>
    <Form kind="order" lines={lines} send={send} done={() => setCart({})} disabled={!lines.length} /></section>;
  else if (p === 'book') body = <section className="wrap page two"><div><h1>Book or enquire</h1><p>Tell us what you need and we will call you back.</p><Img k="about" /></div><Form kind="book" send={send} options={items} /></section>;
  else if (p === 'about') body = <><section className="wrap split page"><div><h1>About {s.name}</h1><p>{s.about}</p></div><Img k="about" /></section><Points /><Gallery /></>;
  else body = <><section className="wrap page two"><div><h1>Contact us</h1>
      {[['Phone', s.phone, 'tel:'], ['Email', s.email, 'mailto:'], ['Address', s.address]].map(([l, v, pre]) => <p key={l}><b>{l}</b><br />{v ? (pre ? <a href={pre + v}>{v}</a> : v) : 'Add in admin panel'}</p>)}
      {s.whatsapp && <a className="btn" href={'https://wa.me/' + s.whatsapp.replace(/\D/g, '')}>Chat on WhatsApp</a>}</div>
    <Form kind="contact" send={send} /></section><Faq /></>;

  const nav = [['', 'Home'], ['list', listName], ['about', 'About'], ['contact', 'Contact']];
  const tabs = [['', 'Home', '⌂'], ['list', listName, '▦'], [act, shop ? 'Cart' : 'Book', shop ? '◍' : '✚'], ['contact', 'Contact', '✆']];
  return (<div className={'site nav-' + d.nav} style={{ '--k':d.scale, '--w':weight(d.font), '--bg':cfg.colors.bg, '--ink':cfg.colors.ink, '--accent':s.accent, '--on':onColor(s.accent), '--card':cfg.colors.card, '--display':`'${d.font}'`, '--text':`'${d.body}'`, '--t0':cfg.colors.tint[0] }}>
    <header className="bar"><A to="" className="logo">{s.name}</A>
      <nav>{nav.map(([t, l]) => <A key={l} to={t} className={(p || '') === t ? 'on' : ''}>{l}</A>)}</nav>
      <A to={act} className="btn small">{shop ? `Cart (${count})` : 'Book now'}</A>
      <button className="burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? '✕' : '☰'}</button></header>
    {menu && <div className="menu">{nav.map(([t, l], i) => <A key={l} to={t}><small>0{i+1}</small>{l}</A>)}</div>}
    <main>{body}</main>
    <footer className="foot"><div className="giant" style={{ fontSize:`clamp(2rem, ${Math.min(11, 140 / s.name.length)}vw, 9rem)` }}>{s.name}</div><p>{s.tagline}</p><p>{nav.map(([t, l]) => <A key={l} to={t}>{l}</A>)}</p>
      <small>© {new Date().getFullYear()} {s.name}{cfg.note ? ' · ' + cfg.note : ''}</small></footer>
    <nav className="tabs">{tabs.map(([t, l, ic]) => <A key={l} to={t} className={(p || '') === t ? 'on' : ''}><i>{ic}</i>{l}{t === 'cart' && count > 0 && <b>{count}</b>}</A>)}</nav>
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>);
}

const words0 = t => t.split(' ').slice(0, 2).join(' ');

function onColor(hex) { const n = parseInt(hex.slice(1), 16); return (0.299*(n>>16) + 0.587*((n>>8)&255) + 0.114*(n&255)) > 150 ? '#111111' : '#ffffff'; }

function Form({ kind, lines, send, done, disabled, options }) {
  const [state, setState] = useState(''), [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target)); setErr(''); setState('busy');
    if (d.service) d.message = d.service + '. ' + (d.message || '');
    try { await send({ ...d, type:kind === 'order' ? 'order' : 'enquiry', lines:lines?.map(l => ({ id:l.id, qty:l.qty })) }); setState('ok'); done?.(); }
    catch (x) { setErr(x.message); setState(''); }
  }
  if (state === 'ok') return <div className="form" role="status"><h2>Thank you!</h2><p>{kind === 'order' ? 'Your order is placed. We will call to confirm it.' : 'We have your message and will call you soon.'}</p></div>;
  return (<form className="form" onSubmit={submit}>
    <h2>{kind === 'order' ? 'Delivery details' : 'Send a message'}</h2>
    <input name="name" placeholder="Your name" required /><input name="phone" placeholder="Phone number" inputMode="tel" required pattern="[+\d][\d\s\-]{6,}" />
    <input name="email" type="email" placeholder="Email (optional)" />
    {kind === 'order' && <textarea name="address" placeholder="Delivery address" rows="3" required />}
    {kind === 'book' && <><select name="service" aria-label="Service">{options.map(o => <option key={o.id}>{o.name}</option>)}</select><input name="date" type="date" aria-label="Preferred date" /></>}
    {kind !== 'order' && <textarea name="message" placeholder="Your message" rows="3" />}
    <input name="website" className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />
    <button className="btn" disabled={disabled || state === 'busy'}>{kind === 'order' ? 'Place order (pay on delivery)' : 'Send'}</button>
    <p className="err" role="alert">{err}</p></form>);
}
