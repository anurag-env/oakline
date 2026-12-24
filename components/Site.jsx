'use client';
import { useEffect, useRef, useState } from 'react';
import { money, onColor } from '../lib/format.js';
import AppLink from './ui/AppLink.jsx';
import Button from './ui/Button.jsx';
import Footer from './ui/Footer.jsx';
import Header from './ui/Header.jsx';
import Media from './ui/Media.jsx';
import ProductCard from './ui/ProductCard.jsx';
import Section from './ui/Section.jsx';
import Steps from './ui/Steps.jsx';
import StaticPage from './StaticPage.jsx';
import OrderForm from './OrderForm.jsx';
import { FAQ_GROUPS, PAGE_CONTENT } from '../lib/pages.js';

const FAQ = ({ items }) => (
  <div className="faq-list reveal">
    {items.map(([q, a]) => (
      <details key={q}>
        <summary>
          <span>{q}</span>
          <span className="faq-icon" aria-hidden="true" />
        </summary>
        <p>{a}</p>
      </details>
    ))}
  </div>
);

export default function Site({ cfg, content, path, send }) {
  const { settings: s, items, reviews, images } = content;
  const shop = cfg.kind === 'shop';
  const listName = shop ? 'Shop' : 'Services';
  const act = shop ? 'cart' : 'book';
  const nav = [
    ['', 'Home'],
    ['list', listName],
    ['about', 'About'],
    ['contact', 'Contact'],
  ];

  const [cart, setCart] = useState({});
  const [ready, setReady] = useState(false);
  const [cat, setCat] = useState('All');
  const [toast, setToast] = useState('');
  const [placed, setPlaced] = useState(false);
  const mainRef = useRef(null);
  const prevPath = useRef(path);
  const cartKey = 'cart-' + cfg.id;

  // Cart is local to the browser and per business.
  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(cartKey)) || {});
    } catch {}
    setReady(true);
  }, [cartKey]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {}
  }, [cart, ready, cartKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (prevPath.current === path) return;
    prevPath.current = path;
    setPlaced(false);
    mainRef.current?.focus({ preventScroll: true });
  }, [path]);

  // Subtle reveal for content that starts below the fold. Elements already in
  // view are left visible so nothing waits on JS.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      entries =>
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        }),
      { rootMargin: '0px 0px -6% 0px' }
    );
    const t = setTimeout(() => {
      document.querySelectorAll('.reveal:not(.in)').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top > window.innerHeight) {
          el.classList.add('wait');
          io.observe(el);
        } else {
          el.classList.add('in');
        }
      });
    }, 30);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [path, cfg.id]);

  const add = (item, n = 1) => {
    setCart(current => {
      const next = { ...current };
      const qty = Math.max(0, Math.min(99, (current[item.id] || 0) + n));
      if (qty) next[item.id] = qty;
      else delete next[item.id];
      return next;
    });
    if (n > 0) setToast(`${item.name} added to cart`);
  };
  const setQty = (id, qty) => {
    setCart(current => {
      const next = { ...current };
      if (qty > 0) next[id] = Math.min(99, qty);
      else delete next[id];
      return next;
    });
  };

  const lines = items.filter(x => cart[x.id] > 0).map(x => ({ ...x, qty: cart[x.id] }));
  const count = lines.reduce((t, l) => t + l.qty, 0);
  const total = lines.reduce((t, l) => t + l.qty * l.price, 0);

  // Uploaded image wins; otherwise show the bundled demo photo.
  const img = key => images?.[key] || cfg.demoImages?.[key];
  const card = (it, i) => (
    <ProductCard
      key={it.id}
      item={it}
      cfg={cfg}
      index={i}
      image={img('item-' + it.id)}
      shop={shop}
      onAdd={item => add(item)}
    />
  );

  const [p, id] = path.split('/');
  const tint = [cfg.colors.tint[0], cfg.colors.tint[1], cfg.colors.tint[2], cfg.colors.tint[3]];

  const Home = () => (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-grid">
          <div className="hero-copy reveal">
            <h1 id="hero-title">{s.heroTitle}</h1>
            <p className="hero-lead">{s.heroSub}</p>
            <div className="hero-actions">
              <Button to="list">{s.cta}</Button>
              <Button to="contact" variant="secondary">
                Contact us
              </Button>
            </div>
          </div>
          <div className="hero-media reveal">
            <div className="hero-frame">
              <Media
                src={img('hero')}
                alt={`${s.tagline} by ${s.name}`}
                cfg={cfg}
                artIndex={0}
                ratio="4 / 3"
                bg="var(--t0)"
                label={`${s.name} hero illustration`}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {cfg.design.sections.map(key => {
        if (key === 'cards') {
          if (!items.length) return null;
          return (
            <Section key={key} id="picks" title="Recommended" action={{ to: 'list', label: 'View all furniture' }}>
              <div className="product-grid reveal">{items.slice(0, 4).map(card)}</div>
            </Section>
          );
        }
        if (key === 'story') {
          return (
            <Section key={key}>
              <div className="story-grid reveal">
                <div className="story-copy">
                  <h2>Our story</h2>
                  <p>{s.about}</p>
                  <Button to="about" variant="secondary">
                    Read our story
                  </Button>
                </div>
                <div className="story-media">
                  <Media
                    src={img('about')}
                    alt={`About ${s.name}`}
                    cfg={cfg}
                    artIndex={1}
                    ratio="4 / 3"
                    label={`${s.name} story illustration`}
                  />
                </div>
              </div>
            </Section>
          );
        }
        if (key === 'gallery') {
          return (
            <Section key={key} id="gallery" title="Gallery">
              <div className="gallery-grid reveal">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                  <Media
                    key={i}
                    src={img('gallery' + i)}
                    alt={`Gallery photo ${i}`}
                    cfg={cfg}
                    artIndex={i}
                    ratio="1 / 1"
                    label={`Gallery illustration ${i}`}
                  />
                ))}
              </div>
            </Section>
          );
        }
        if (key === 'steps') {
          return (
            <Section
              key={key}
              id="how-it-works"
              title="How it works"
              lead="A simple, personal process — from your first look to delivery."
            >
              <Steps steps={cfg.steps} />
            </Section>
          );
        }
        if (key === 'faq') {
          return (
            <Section key={key} id="faqs" title="FAQs" className="faq-section">
              <FAQ items={cfg.faq} />
            </Section>
          );
        }
        return null;
      })}

      {reviews?.length > 0 && (
        <Section id="reviews" title="Customer reviews">
          <div className="reviews-grid reveal">
            {reviews.map((r, i) => (
              <figure className="review-card" key={i}>
                <blockquote>
                  <p>“{r.text}”</p>
                </blockquote>
                <figcaption>
                  <cite>{r.name}</cite>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}
    </>
  );

  const List = () => {
    const cats = ['All', ...new Set(items.map(x => x.cat).filter(Boolean))];
    const activeCat = cats.includes(cat) ? cat : 'All';
    const shown = items.filter(x => activeCat === 'All' || x.cat === activeCat);
    return (
      <section className="page-section">
        <div className="wrap">
          <h1>{listName}</h1>
          {cats.length > 1 && (
            <div className="chips" role="group" aria-label="Filter by category">
              {cats.map(c => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={activeCat === c}
                  onClick={() => setCat(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <p className="result-count" aria-live="polite">
            {shown.length} {shown.length === 1 ? (shop ? 'piece' : 'service') : shop ? 'pieces' : 'services'}
          </p>
          {shown.length > 0 ? (
            <div className="product-grid list-grid reveal">{shown.map(card)}</div>
          ) : (
            <div className="empty-state list-grid">
              <h2>Nothing here yet</h2>
              <p>No {shop ? 'pieces' : 'services'} match this category right now.</p>
              {activeCat !== 'All' && (
                <Button variant="secondary" onClick={() => setCat('All')}>
                  Show all
                </Button>
              )}
            </div>
          )}
        </div>
      </section>
    );
  };

  const Item = () => {
    const it = items.find(x => x.id === id);
    if (!it) {
      return (
        <section className="page-section">
          <div className="wrap">
            <div className="empty-state">
              <h1>Piece not found</h1>
              <p>This item may have been moved or removed.</p>
              <Button to="list">Back to {listName}</Button>
            </div>
          </div>
        </section>
      );
    }
    const index = items.findIndex(x => x.id === it.id);
    const related = items.filter(x => x.id !== it.id);
    return (
      <>
        <section className="page-section">
          <div className="wrap detail-grid">
            <div className="detail-media">
              <Media
                src={img('item-' + it.id)}
                alt={it.name}
                cfg={cfg}
                artIndex={index}
                ratio="4 / 3"
                label={`${it.name} illustration`}
              />
            </div>
            <div className="detail-info">
              {it.cat && <span className="p-cat">{it.cat}</span>}
              <h1>{it.name}</h1>
              <p className="detail-price">{money(it.price)}</p>
              <p className="detail-desc">{it.desc}</p>
              <div className="detail-actions">
                {shop && it.price > 0 ? (
                  <>
                    <Button onClick={() => add(it)} aria-label={`Add ${it.name} to cart`}>
                      Add to cart
                    </Button>
                    <Button to="cart" variant="secondary">
                      Go to cart
                    </Button>
                  </>
                ) : (
                  <Button to={shop ? 'contact' : 'book'}>{shop ? 'Ask for price' : 'Book or enquire'}</Button>
                )}
              </div>
              {cfg.faq?.length > 0 && (
                <div className="detail-faq">
                  <h2>FAQs</h2>
                  <div className="faq-list">
                    {cfg.faq.map(([q, a]) => (
                      <details key={q}>
                        <summary>
                          <span>{q}</span>
                          <span className="faq-icon" aria-hidden="true" />
                        </summary>
                        <p>{a}</p>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
        {related.length > 0 && (
          <Section id="related" title="More from the collection" className="related">
            <div className="product-grid reveal">{related.slice(0, 4).map(card)}</div>
          </Section>
        )}
      </>
    );
  };

  const Cart = () => (
    <section className="page-section">
      <div className="wrap">
        <h1>Your cart</h1>
        {placed ? (
          <div className="form-success summary-card" role="status">
            <h2>Thank you!</h2>
            <p>Your order is placed — we will call you to confirm the details.</p>
            <div>
              <Button to="list" variant="secondary">
                Continue shopping
              </Button>
            </div>
          </div>
        ) : !lines.length ? (
          <div className="empty-state cart-empty">
            <h2>Your cart is empty</h2>
            <p>Explore the collection and add the pieces you love — we will confirm everything with you by phone.</p>
            <Button to="list">Start shopping</Button>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items" aria-label="Items in your cart">
              {lines.map(l => (
                <div className="line-item" key={l.id}>
                  <Media
                    src={img('item-' + l.id)}
                    alt={l.name}
                    cfg={cfg}
                    artIndex={items.findIndex(x => x.id === l.id)}
                    ratio="1 / 1"
                    label={`${l.name} illustration`}
                  />
                  <div className="line-info">
                    <AppLink to={`item/${l.id}`}>{l.name}</AppLink>
                    <small>{money(l.price)} each</small>
                  </div>
                  <div className="line-controls">
                    <span className="line-total">{money(l.price * l.qty)}</span>
                    <div className="qty">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${l.name}`}
                        onClick={() => add(l, -1)}
                      >
                        −
                      </button>
                      <output aria-label={`Quantity of ${l.name}`}>{l.qty}</output>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${l.name}`}
                        onClick={() => add(l, 1)}
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="link-btn" onClick={() => setQty(l.id, 0)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <OrderForm
                kind="order"
                lines={lines}
                send={send}
                done={() => {
                  setCart({});
                  setPlaced(true);
                }}
                summary={
                  <div>
                    <div className="summary-total">
                      <span>Total</span>
                      <b>{money(total)}</b>
                    </div>
                    <p className="summary-note">
                      Pay on delivery. We will confirm your order and delivery details by phone.
                    </p>
                  </div>
                }
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );

  const About = () => {
    const story = cfg.aboutContent || {};
    return (
      <>
        <section className="page-section">
          <div className="wrap story-grid">
            <div className="story-copy reveal">
              <h1>{story.title || `About ${s.name}`}</h1>
              <p className="about-lead">{s.about}</p>
              <div className="hero-actions">
                <Button to="list">Explore</Button>
                <Button to="#gallery" variant="secondary">
                  Gallery
                </Button>
              </div>
            </div>
            <div className="story-media reveal">
              <Media
                src={img('about')}
                alt={`About ${s.name}`}
                cfg={cfg}
                artIndex={1}
                ratio="4 / 3"
                label={`${s.name} story illustration`}
              />
            </div>
          </div>
        </section>

        <section className="page-section about-story-section">
          <div className="wrap about-story-grid">
            {story.paragraphs?.length > 0 && (
              <div className="about-story-copy reveal">
                {story.paragraphs.map(text => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            )}
            {cfg.points?.length > 0 && (
              <aside className="about-guides reveal" aria-label="What guides our work">
                <h2>What guides our work</h2>
                <div className="about-guides-list">
                  {cfg.points.map(([title, text]) => (
                    <div className="guide-item" key={title}>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </div>
                  ))}
                </div>
              </aside>
            )}
          </div>
        </section>

        {cfg.steps?.length > 0 && (
          <Section
            id="how-it-works"
            title="How it works"
            lead="From choosing a piece to the day it arrives, the process stays simple and personal."
          >
            <Steps steps={cfg.steps} />
          </Section>
        )}

        <Section id="gallery" title="Gallery" lead="A closer look at the pieces and details that shape our work.">
          <div className="gallery-grid reveal">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <Media
                key={i}
                src={img('gallery' + i)}
                alt={`Gallery photo ${i}`}
                cfg={cfg}
                artIndex={i}
                ratio="1 / 1"
                label={`Gallery illustration ${i}`}
              />
            ))}
          </div>
        </Section>
      </>
    );
  };

  const Contact = () => {
    const details = [
      ['Phone', s.phone, 'tel:'],
      ['Email', s.email, 'mailto:'],
      ['Address', s.address],
    ].filter(([, value]) => value);
    return (
      <>
        <section className="page-section">
          <div className="wrap contact-centered">
            <div className="contact-copy reveal">
              <h1>Contact us</h1>
              {details.length > 0 ? (
                <dl className="contact-list">
                  {details.map(([label, value, protocol]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {protocol ? (
                          <AppLink href={protocol + value}>{value}</AppLink>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="section-lead">
                  Have a question about a piece or a custom size? Send us a message and we will call you back.
                </p>
              )}
              {s.whatsapp && (
                <Button
                  href={'https://wa.me/' + s.whatsapp.replace(/\D/g, '')}
                  variant="secondary"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Chat on WhatsApp
                </Button>
              )}
            </div>
            <OrderForm kind="contact" send={send} />
          </div>
        </section>
        {cfg.faq?.length > 0 && (
          <Section id="faqs" title="FAQs" className="faq-section">
            <FAQ items={cfg.faq} />
          </Section>
        )}
      </>
    );
  };

  const FaqsPage = () => (
    <>
      <section className="page-section">
        <div className="wrap page-head-centered">
          <h1>FAQs</h1>
          <p className="section-lead">
            Answers about ordering, delivery, sizes and wood options. Can’t find what you need?{' '}
            <AppLink to="contact" className="section-link">
              Contact us
            </AppLink>
            .
          </p>
        </div>
      </section>
      <section className="page-section faq-page-section">
        <div className="wrap faq-page">
          {FAQ_GROUPS.map(group => (
            <section className="faq-group" key={group.title}>
              <h2>{group.title}</h2>
              <FAQ items={group.items} />
            </section>
          ))}
        </div>
      </section>
      <section className="page-section faq-page-cta">
        <h2>Still have a question?</h2>
        <p className="section-lead">Send us a message and we will call you back.</p>
        <div className="hero-actions">
          <Button to="contact">Contact us</Button>
          <Button to="list" variant="secondary">
            Browse furniture
          </Button>
        </div>
      </section>
    </>
  );

  let body;
  if (!p) body = <Home />;
  else if (p === 'list') body = <List />;
  else if (p === 'item') body = <Item />;
  else if (p === 'cart') body = <Cart />;
  else if (p === 'book') body = <Book />;
  else if (p === 'about') body = <About />;
  else if (p === 'faqs') body = <FaqsPage />;
  else if (PAGE_CONTENT[p]) body = <StaticPage page={PAGE_CONTENT[p]} />;
  else body = <Contact />;

  function Book() {
    return (
      <section className="page-section">
        <div className="wrap contact-layout">
          <div className="contact-copy reveal">
            <h1>Book or enquire</h1>
            <p className="section-lead">Tell us what you need and we will call you back.</p>
            <Media
              src={img('about')}
              alt={`About ${s.name}`}
              cfg={cfg}
              artIndex={1}
              ratio="4 / 3"
              label={`${s.name} story illustration`}
            />
          </div>
          <OrderForm kind="book" send={send} options={items} />
        </div>
      </section>
    );
  }
  return (
    <div
      className="site"
      style={{
        '--bg': cfg.colors.bg,
        '--surface': cfg.colors.card,
        '--ink': cfg.colors.ink,
        '--accent': s.accent || cfg.colors.accent,
        '--on': onColor(s.accent || cfg.colors.accent),
        '--t0': cfg.colors.tint[0],
        '--t1': cfg.colors.tint[1],
        '--t2': cfg.colors.tint[2],
        '--t3': cfg.colors.tint[3],
        '--font-display': `'${cfg.design.font}', Georgia, serif`,
        '--font-body': `'${cfg.design.body}', system-ui, sans-serif`,
      }}
    >
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header settings={s} path={path} count={count} shop={shop} act={act} nav={nav} />
      <main id="main" ref={mainRef} tabIndex={-1}>
        {body}
      </main>
      <Footer settings={s} nav={nav} />
      <div className="toast" role="status" aria-live="polite" data-show={toast ? 'true' : 'false'}>
        {toast}
      </div>
    </div>
  );
}
