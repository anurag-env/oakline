import { useEffect, useState } from 'react';
import { slots } from '../lib/slots.js';
export default function Admin({ cfg, api, siteHref, onSite }) {
  const [c, setC] = useState(null), [tab, setTab] = useState('Images'), [msg, setMsg] = useState(''), [pw, setPw] = useState('');
  const [login, setLogin] = useState(false), [orders, setOrders] = useState([]), [db, setDb] = useState(true), [dirty, setDirty] = useState(false);
  const load = () => api.load().then(r => { setC(r.content); setDb(r.database); setLogin(false); setMsg(''); })
    .catch(e => { if (e.status === 401) setLogin(true); else setMsg(e.message); });
  useEffect(() => { load(); }, []);
  useEffect(() => { if (tab === 'Orders' && c) api.orders().then(setOrders).catch(e => setMsg(e.message)); }, [tab, Boolean(c)]);
  if (login) return (<div className="adm adm-login"><form onSubmit={e => { e.preventDefault(); api.login(pw).then(load).catch(x => setMsg(x.message)); }}>
    <h1>{cfg.name} admin</h1><input type="password" placeholder="Admin password" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
    <button>Log in</button><p role="status">{msg}</p></form></div>);
  if (!c) return <div className="adm"><p>{msg || 'Loading…'}</p></div>;
  const change = next => { setC(next); setDirty(true); };
  const set = (k, v) => change({ ...c, settings:{ ...c.settings, [k]:v } });
  const row = (list, i, k, v) => change({ ...c, [list]:c[list].map((x, j) => j === i ? { ...x, [k]:v } : x) });
  const drop = (list, i) => change({ ...c, [list]:c[list].filter((_, j) => j !== i) });
  const save = async (next = c) => { try { setMsg('Saving…'); await api.save(next); setDirty(false); setMsg('Saved. Your website is updated.'); } catch (e) { setMsg(e.message); } };
  async function upload(key, file) {
    if (!file) return;
    try { setMsg('Uploading…'); const { url } = await api.upload(file); const next = { ...c, images:{ ...c.images, [key]:url } }; setC(next); await save(next); }
    catch (e) { setMsg(e.message); }
  }
  const shop = cfg.kind === 'shop';
  const FIELDS = [['name','Business name'],['tagline','Tagline'],['heroTitle','Main heading'],['heroSub','Heading text'],['cta','Button text'],['about','About your business'],['marquee','Moving ribbon words (use | between)'],['phone','Phone'],['whatsapp','WhatsApp number with country code'],['email','Email'],['address','Address'],['accent','Main colour']];
  return (<div className="adm">
    <header><b>{c.settings.name} admin</b><span>
      {onSite ? <button className="ghost" onClick={onSite}>View website</button> : <a href={siteHref}>View website</a>}
      <button className="ghost" onClick={() => api.logout().then(() => { setC(null); setLogin(true); })}>Log out</button></span></header>
    {!db && <p className="warn">No database connected. Add MONGODB_URI on the server to save changes and receive {shop ? 'orders' : 'enquiries'}.</p>}
    <nav>{['Images','Content',shop?'Products':'Services','Reviews','Orders'].map(t => <button key={t} className={tab===t?'on':''} onClick={() => setTab(t)}>{t==='Orders' && !shop ? 'Enquiries' : t}</button>)}</nav>
    {tab === 'Images' && <div className="adm-grid">{slots(cfg.look, cfg.kind, c.items).map(s => (<div className="adm-card" key={s.key}>
      <div className="adm-thumb">{c.images[s.key] ? <img src={c.images[s.key]} alt="" /> : <span>{s.w} × {s.h}</span>}</div>
      <b>{s.label}</b><small>{s.w} × {s.h} px. {s.note}. Shows on: {s.page}.</small>
      <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={'Upload ' + s.label} onChange={e => upload(s.key, e.target.files[0])} />
    </div>))}</div>}
    {tab === 'Content' && <div className="adm-form">{FIELDS.map(([k, l]) => (<label key={k}>{l}
      {k==='about'||k==='heroSub' ? <textarea rows="3" value={c.settings[k]} onChange={e => set(k, e.target.value)} />
        : <input type={k==='accent'?'color':'text'} value={c.settings[k]} onChange={e => set(k, e.target.value)} />}</label>))}</div>}
    {(tab === 'Products' || tab === 'Services') && <div className="adm-form">{c.items.map((it, i) => (<fieldset key={it.id}>
      <label>Name<input value={it.name} onChange={e => row('items', i, 'name', e.target.value)} /></label>
      <label>Category<input value={it.cat} onChange={e => row('items', i, 'cat', e.target.value)} /></label>
      <label>Price in ₹ (0 shows “On request”)<input type="number" min="0" value={it.price} onChange={e => row('items', i, 'price', Number(e.target.value))} /></label>
      <label>Description<textarea rows="3" value={it.desc} onChange={e => row('items', i, 'desc', e.target.value)} /></label>
      <button className="ghost" onClick={() => drop('items', i)}>Remove</button></fieldset>))}
      <button className="ghost" onClick={() => change({ ...c, items:[...c.items, { id:'n' + Date.now().toString(36), name:'New item', cat:'General', price:0, desc:'' }] })}>Add new</button></div>}
    {tab === 'Reviews' && <div className="adm-form"><p>Add only real reviews from your customers. The reviews section stays hidden until you add one.</p>
      {c.reviews.map((r, i) => (<fieldset key={i}><label>Customer name<input value={r.name} onChange={e => row('reviews', i, 'name', e.target.value)} /></label>
      <label>Review<textarea rows="3" value={r.text} onChange={e => row('reviews', i, 'text', e.target.value)} /></label>
      <button className="ghost" onClick={() => drop('reviews', i)}>Remove</button></fieldset>))}
      <button className="ghost" onClick={() => change({ ...c, reviews:[...c.reviews, { name:'', text:'' }] })}>Add review</button></div>}
    {tab === 'Orders' && <div className="adm-form">{!orders.length && <p>Nothing yet. New {shop ? 'orders and messages' : 'enquiries'} appear here.</p>}
      {orders.map(o => (<fieldset key={o._id}><b>{o.type === 'order' ? 'Order · ₹' + o.total.toLocaleString('en-IN') : 'Enquiry'} · {o.name} · {o.phone}</b>
        <small>{new Date(o.at).toLocaleString('en-IN')} {o.email}</small>
        {o.lines && <small>{o.lines.map(l => l.qty + ' × ' + l.name).join(', ')}</small>}
        <small>{[o.address, o.date, o.message].filter(Boolean).join(' · ')}</small>
        <select aria-label="Status" value={o.status} onChange={e => api.status(o._id, e.target.value).then(() => setOrders(orders.map(x => x._id === o._id ? { ...x, status:e.target.value } : x))).catch(x => setMsg(x.message))}>
          {['new','confirmed','done','cancelled'].map(s => <option key={s}>{s}</option>)}</select></fieldset>))}</div>}
    <footer><span role="status">{msg || (dirty ? 'You have unsaved changes' : '')}</span><button onClick={() => save()}>Save changes</button></footer>
  </div>);
}
