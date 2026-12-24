# Oakline Atelier — UI/UX audit, plan and changes

## 1. Audit (before changes)

**Stack found:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, plain JavaScript, one handwritten global stylesheet (`app/globals.css`), MongoDB Atlas content via `lib/db.js`, all public routes rendered by `app/[[...path]]/page.jsx` → `Client.jsx` → `components/Site.jsx`, admin panel in `components/Admin.jsx` with JSON API routes under `app/api/`. Fonts loaded from Google Fonts (`lib/fonts.js`). Cart stored in `localStorage`. Images stored in MongoDB (`/api/img/[id]`) with inline SVG placeholders from `components/Art.jsx` when no upload exists.

**Pages checked at 360, 768 and 1440 px:** `/`, `/list`, `/item/i1`, `/about`, `/contact`, `/cart` (acts as checkout), plus `/admin` and unknown paths.

| # | Severity | File | Problem found |
|---|----------|------|---------------|
| 1 | High | `components/Site.jsx` (old quote hero) | Stray closing quote `”` after "Oakline Atelier · Solid wood furniture" (`.mark` span). Hero subtitle was concatenated inside the `<h1>` with the title, so the heading read as two sentences. |
| 2 | High | `components/Site.jsx` (old contact page) | Public contact page printed **"Add in admin panel"** in place of empty phone/email/address values. |
| 3 | High | `components/Site.jsx`, `app/globals.css` | Mobile had both a hamburger overlay and a bottom nav. The overlay stayed open when tapping the current page, ignored Escape, did not lock scroll/trap focus, and the fixed bottom nav overlapped it. |
| 4 | High | `components/Site.jsx` (old `Form`) | Inputs used placeholders instead of labels; validation relied on browser bubbles plus one vague server error; no `aria-invalid` / `aria-describedby`; no focus-to-first-error. |
| 5 | High | `components/Site.jsx`, `lib/slots.js`, `components/Art.jsx` | No real product/gallery photos uploaded (only the same chair illustration repeated), generic alt text (`Main hero`, `Gallery 1`), and uploaded item images (portrait 1200×1500 per admin guide) were forced into a 4:3 landscape card crop. |
| 6 | High | `app/` | No custom `not-found` or `error` boundary; unknown routes showed Next's unstyled default 404. |
| 7 | Medium | `app/globals.css`, `components/Site.jsx` | Hero image sat in a 16:10 stage while the admin guide requested a 1200×1500 portrait hero — an uploaded hero photo would overflow/mismatch. |
| 8 | Medium | `components/Site.jsx`, `app/globals.css` | `cards: "stack"` overlay covered ~60% of the product image on mobile and the overlay body was 153 px over a 246 px card. |
| 9 | Medium | `components/Site.jsx` | Empty cart still rendered the whole delivery form with a disabled submit button. After a successful order the cart cleared and the success message could disappear immediately. |
| 10 | Medium | `components/Site.jsx` | Cart had no per-line total, no remove action, qty buttons labelled only "Less/More" (repeated per item), and product "Add +" buttons had no accessible name. |
| 11 | Medium | `components/Site.jsx` | Nav had no `aria-current`; "Shop" was never marked active on `/item/...`; no skip link. |
| 12 | Medium | `components/Site.jsx` | About page jumped from `<h1>` to `<h3>` for the three value tiles; item page FAQ had no heading; mobile nav used glyph characters (`⌂ ▦ ◍ ✆`) that screen readers announce. |
| 13 | Medium | `app/layout.jsx`, `app/[[...path]]/page.jsx` | Every route shared one title/description; no favicon; admin was indexable. |
| 14 | Medium | `components/Site.jsx` | No route loading feedback; no error state; upload/order/save errors only in small text. |
| 15 | Medium | `app/globals.css` | Colours, radii, spacing and shadows were hard-coded; duplicate rules (`.site a` twice, `.img` twice); dozens of unused template variants shipped in CSS (~85 very long lines); no design tokens. |
| 16 | Medium | whole app | No smooth scrolling; `html{scroll-behavior:smooth}` globally; `window.scrollTo(0,0)` on every route change ignored reduced-motion preferences. |
| 17 | Medium | `components/Site.jsx`, `components/Art.jsx` | Raw `<img>` tags with no lazy loading, no `fetchPriority`, no width/height or reserved aspect ratio on placeholders; no image optimisation. |
| 18 | Low | `lib/slots.js` | Admin offered a **Wide banner** upload slot that is never rendered anywhere on this site. |
| 19 | Low | `app/globals.css` | Footer links were ~22 px tall, logo link 21 px tall; tap targets under 24 px. |
| 20 | Low | `components/Admin.jsx` | Admin password input had only a placeholder; admin UI uses separate hard-coded greys (kept functional, visual refresh out of scope). |
| 21 | Low (backend) | `lib/auth.js`, `app/api/orders/route.js` | In-memory rate-limit `Map` never prunes keys; order API does not validate email format/address length beyond truncation; no alt/width/height metadata stored with uploaded images. |

### Plan

1. **Design tokens** in `app/globals.css`: colour (off-white `#fbf8f4`, surface white, deep brown ink `#1f1a14`, muted `#6b6259`, one accent `#8a4b1f` + deeper hover `#6e3a17`, 4 tints, semantic `--on` computed from accent), type scale (`--text-xs` … `--text-display`; Marcellus display / Manrope body), spacing, radius, shadow, motion, max width. Banner-accessible contrast verified for all combinations used (muted/bg 5.64, accent/bg 6.38, white/accent 6.76, danger/white 7.51, ink/tint 13+).
2. **Reusable components** in `components/ui/`: `Button`, `ProductCard`, `Section`, `Field` (Input), `Media`, `Header`, `Footer`, `AppLink`; plus `OrderForm` and `SmoothScroll`. Rewrite `Site.jsx` on top of them for the active design (quote hero, stack look, minimal nav, sections as configured) instead of duplicated inline variants.
3. **UX fixes:** hero restructure (eyebrow → h1 → lead → single primary CTA + secondary), fixed-ratio image frames, complete card hover/focus states, toast + cart badge feedback, explicit empty/loading/error states, labelled forms with inline validation, accessible native `<details>` FAQ accordion, single mobile bottom nav + header cart with badge, skip link, focus management.
4. **Lenis** (`lenis` 1.3.32, the only new dependency; adds `lenis/react` + `lenis/dist/lenis.css`): initialised once in `components/SmoothScroll.jsx` at layout level, route change scrolls to top instantly, in-page anchors smooth-scroll and move focus, disabled completely when `prefers-reduced-motion: reduce`, CSS scroll-behaviour smooth removed.
5. **Build + verify** after each step at 360/768/1440 px, keyboard/skip-link, cart/order/contact flows (with mocked network success so no test orders are written to Atlas).

## 2. What changed

### Design system and components
- `app/globals.css`: rewritten around tokens (colour, type, spacing, radius, shadow, motion). Public site and admin styles separated; reduced-motion rules kept. Removed unused template hero/card variant CSS. Admin CSS preserved.
- New components:
  - `components/ui/Button.jsx` — primary/secondary, small, renders `<button>`, Next `<Link>` or external `<a>`.
  - `components/ui/ProductCard.jsx` — fixed 4:3 media, category, name, price, Add/View, hover lift + shadow, visible focus.
  - `components/ui/Section.jsx` — consistent section wrapper + heading/action row.
  - `components/ui/Field.jsx` — labelled input/textarea/select with optional flag, `aria-invalid`, `aria-describedby` and inline error text.
  - `components/ui/Media.jsx` — one fixed-ratio media slot; renders uploaded image (with alt, `loading="lazy"`, `decoding="async"`, hero eager/high priority) or built-in artwork.
  - `components/ui/Header.jsx` — desktop nav with `aria-current`, cart button with count badge, mobile bottom nav with SVG icons + aria-label. **Hamburger removed** (single clear mobile nav purpose).
  - `components/ui/Footer.jsx` — token-styled footer with accessible nav targets.
  - `components/ui/AppLink.jsx` — Next `Link` for internal routes, plain anchors for external/protocol links.
  - `components/OrderForm.jsx` — reusable order/contact/book form with inline validation, max lengths matching backend, busy/success/error states, honeypot field properly hidden.
  - `components/SmoothScroll.jsx` — Lenis setup + route/anchor handling + reduced-motion opt-out.
  - `components/RouteProgress.jsx` — slim top loading bar for client navigations (kept separate from `loading.jsx` so `notFound()` still returns HTTP 404).
- `lib/format.js` — shared `money()` and `onColor()` helpers.

### Page-level fixes
- **Home hero:** removed stray `”`; heading now only the title; eyebrow tagline, lead sentence and two CTAs separated; hero image in a 4:3 arch frame with `HeroArt` fallback.
- **Sections:** Best picks with 4-col desktop / 2-col tablet & mobile grid; Story split; Gallery 4:1 square grid (2×2 mobile); How it works steps; native `<details>` FAQ styled as accordion (custom +/− marker, 56 px summary rows, hover/focus).
- **Shop (`/list`):** category chips with `aria-pressed`, live result count, empty-filter state with reset.
- **Item (`/item/i1`):** sticky 4:3 media, category/name/price/description, labelled Add to cart/Go to cart, FAQ with heading, related products grid.
- **Cart/checkout (`/cart`):** proper empty state; line items with thumbnail, unit price, line total, labelled qty stepper and Remove; sticky order summary with total + pay-on-delivery note (existing copy); explicit success panel after ordering; form hidden when empty.
- **About:** story split, highlights as `<h2>` cards (no heading skip), Gallery reused.
- **Contact:** empty phone/email/address rows are no longer rendered (no more "Add in admin panel"); `<dl>` contact list; WhatsApp only when configured; labelled form; FAQ.
- **404 / error:** `app/not-found.jsx` styled with header/footer, `app/error.jsx` with retry + home, proper HTTP 404 still verified (`/nope` → 404).
- **SEO/meta:** per-route `generateMetadata` (home, Shop, item name/description, About, Contact, Cart, Book, not-found `noindex`); admin layout `title: "Admin"` + `noindex`; `app/icon.svg` favicon; Google Fonts preconnect; `theme-color`.
- **Images/alt:** every `<img>` has alt (`item.name`, `About {name}`, `Gallery photo N`, hero tagline/name); placeholders are labelled `role="img"` illustrations; fixed aspect ratios prevent layout shift. `lib/slots.js` dimensions now match rendered ratios (hero 1600×1200, items 1200×900, about 1600×1200, gallery 1200×1200); removed unused "Wide banner" slot.
- **A11y:** skip link (first Tab stop, instantly visible, focuses `<main>` + scrolls top); `aria-current` on nav/cart; labelled qty/cart buttons; toast always mounted `role="status" aria-live="polite"`; decorative SVG icons `aria-hidden`; focus moves to `<main>` on route change only (not initial load); all interactive targets ≥ 24 px (logo 44 px, footer links 44 px).
- **Lenis:** route changes resolve at top (`immediate`), anchor clicks smooth-scroll with focus transfer, reduced-motion users get native scrolling with no Lenis instance (`html` class verified empty under emulated `prefers-reduced-motion: reduce`).
- **Forms:** validation messages: empty required name/phone/address, phone rules match the server (7–15 digits, optional leading `+`, spaces/`-`, max 20 chars), optional email format and all max lengths checked; first invalid field focused; errors cleared on edit; server errors shown in `role="alert"`; success panels confirmed.

### Dependency added
- `lenis@1.3.32` (`package.json`, `package-lock.json`): requested smooth-scroll library; no other libraries added. Built-in browser APIs used for everything else.

## 3. Verification performed
- `npm run build` passes after each step (final: compiled clean, 6 static/route entries, 0 errors).
- Headless Chrome checks at **360, 768, 1440 px** on `/`, `/list`, `/item/i1`, `/about`, `/contact`, `/cart`, `/nope`: no horizontal overflow, no clipped text, no console errors/warnings; headings in order; no sub-24 px targets.
- Grid check: 4 columns at 1440, 2 at 768, 2 at 360; cart layout 1 column ≤900 px, 2 columns desktop; cart with 2 items has no overflow.
- Interactions: add to cart updates toast (`"Low Lounge Chair added to cart"`), header count/aria-label and `localStorage`; mobile nav active state; empty-cart validation (3 inline errors + focus to first); invalid phone/email messages; mocked successful order clears cart and shows success; contact success; FAQ `<details>` toggles; skip link visible on first Tab and focuses main; Lenis route reset `scrollY = 0`; reduced-motion removes Lenis.
- 404 statuses verified: `/nope` → 404, `/item/zzz` → 404, `/book` on shop → 404.

## 4. Still needs backend / content work
- **Real content and photos:** upload actual product, hero, about and gallery photos via `/admin` (currently the site correctly shows built-in placeholder illustrations). Real contact details (phone/email/address/WhatsApp) also still need to be entered in `/admin` — until then those rows are hidden from customers.
- **Image pipeline:** `/api/img/[id]` serves the original upload (up to 4 MB) directly; no resized variants, thumbnails, WebP/AVIF conversion, or `srcset`. Add server-side resizing/CDN and return `width`/`height` metadata to eliminate any remaining overhead.
- **Image alt editor:** alt text is currently derived from product name / section name. Add per-image alt text (and caption) fields in the content schema (`lib/content.js` clean + admin Images tab) if editors need custom alt.
- **Remaining API hardening:** rate limiting is an in-memory `Map` (`lib/auth.js`) that never prunes keys in a long-running process; add persistent/distributed limiting and extra spam protection beyond the honeypot if traffic grows. Email format and strict order validation are now enforced server-side in `lib/orders.js`.
- **Policies/payments (pre-existing README caveats):** no privacy/terms pages and no online payment gateway (pay on delivery only) — out of scope for UI work, still to add before real customers.
- **Admin panel visual pass:** admin remains functional and on its own compact style; it was not migrated to the public design tokens beyond keeping it working.

## 5. Duplicate-order protection (idempotency key)

> History note: commit `974096f` (storefront UI redesign) also contains part of step 4 — the `lib/db.js` and `lib/orders.js` idempotency changes; the remaining step 4 changes (`CHANGES.md`, `components/OrderForm.jsx`, `tests/orders.test.js`) were committed separately in `c407ed8`.
- `lib/db.js`: added unique partial index `orders_idempotency_key_idx` on `{ idempotencyKey: 1 }` with `partialFilterExpression: { idempotencyKey: { $type: 'string' } }`, so existing orders without a key remain valid.
- `lib/orders.js`: requires and validates `idempotencyKey` (16–64 chars, `[A-Za-z0-9_-]`); stores a SHA-256 fingerprint of the normalized request; duplicate-key (`11000`) errors are resolved via lookup — same fingerprint returns the original order with `{ ok:true, order }`, different fingerprint returns 409; no check-then-insert.
- `components/OrderForm.jsx`: generates one key per submission/retry, reuses it after failed attempts, resets on success or any cart/details change; sends `idempotencyKey`; submit button is disabled while sending and duplicate concurrent submits are blocked with a ref guard.
- `tests/orders.test.js`: added invalid-key, retry-original, 409-conflict, parallel-request, old-orders-without-key tests; updated index assertions.

## 6. Follow-up UI requests
- **Logo image + header wordmark:** copied the supplied desktop image (`WhatsApp Image 2026-12-24 at 4.48.37 PM.jpeg`) into `public/oakline-logo.jpg` (512px) and `app/icon.jpeg` (64px favicon, replacing `app/icon.svg`). Header now shows the logo image to the left of the company name, with "Oakline" / "Atelier" stacked on two rows; footer uses the same mark and two-row wordmark.
- **Cart as Amazon-style icon:** header cart text replaced with a circular cart icon button plus a count bubble over the icon (always visible, updates immediately, `aria-label="Cart, N items"`); mobile bottom nav remains navigation-only.
- **FAQ:** expanded from 3 to 8 factual questions (ordering, sizes, wood options, delivery, payment, returns, contact), heading renamed from "Questions" to "FAQs", list constrained to 820px and centred, plus icon turns into a cross (×) when opened via `details[open]` rotation.
- **Footer rebuilt:** three-column layout with logo/brand/tagline/contact, Explore links, conversation CTA with buttons, bottom bar with copyright + back-to-top; responsive 1–2–3 columns; better contrast and hover/active micro-interactions.
- **Recommended:** home "Best picks" renamed "Recommended", "View all" → "View all furniture".
- **Copy refresh:** updated all customer-facing copy in `lib/config.js` and synced the live MongoDB content via authenticated `/api/content` PUT (tagline, hero subhead, CTA, about, item descriptions, process steps, values, 8 FAQs, about page narrative/quote/CTA). No new claims, prices, reviews or policies were invented.
- **Button interaction (exact Tsifrix disc effect):** all `.btn` buttons, filter `.chip`s and cart qty buttons now use the tsifrix.com CTA hover: a 167px ink disc rises from below (`translate(-50%, 67px)` → `translate(-50%, 0) scale(1.47)`, `1s cubic-bezier(0.66,0,0.34,1)`), fill and label switch to ink/white, plus a press scale on `:active`. Verified computed transform/background in headless Chrome.
- **Hover/click polish:** product cards lift with image zoom and press response, FAQ rows hover/active tint, footer links slide underline/dash, section arrows shift on hover, step cards lift with connectors.
- **How it works:** rebuilt as three numbered cards with icons, a lead line and desktop connector arrows; stacks cleanly on mobile.
- **About page:** expanded from one sentence into a full page — narrative introduction, three-paragraph story + pull quote, "What guides our work" cards, process steps, dark CTA band, and gallery.

## 7. Second UI polish pass
- **Tsifrix colour theme applied:** adopted tsifrix.com's palette tokens — brand orange `#e8632c` / `#d4571f` / `#b84a1a` (accessible accent for text/buttons `#b84a1a`), warm neutrals (ink `#1b1512`, muted `#5f5148`, cream `#fbf6f1`, deep cream `#f2e9e1`, lines `#eadfd6` / `#d9c9bc`), brand tints for illustrations/cards; updated `lib/config.js`, `app/globals.css` tokens and the live MongoDB accent via `/api/content`.
- **Logo frame removed:** generated transparent line-art assets from the supplied image (`public/oakline-logo-ink.png` for light header, `public/oakline-logo-light.png` for dark footer); removed border/radius/box-shadow/frame styles; kept the logo image to the left of the two-row "Oakline / Atelier" wordmark.
- **Header navigation centred + Tsifrix hover:** header layout is now `1fr auto 1fr` with the four links centred between brand and cart; each link has the tsifrix growing underline (0 → 100% width, 300ms, brand orange) on hover/focus/current, with active colour.
- **Font sizes reduced:** step numbers `01 / 02 / 03` are now small uppercase pills (11.5px) instead of large display numerals; footer "Explore" and "Start a conversation" headings fixed to small eyebrow-size labels (`.footer .footer-heading`) so they no longer inherit the `h2` display size.
- **Card borders removed:** product cards, step cards, point/guide cards, review cards, form cards, empty states and guide panels now use surface/soft shadow only (no borders). Icon/button/input borders and list dividers remain.
- **Eyebrows removed everywhere:** removed the eyebrow tagline line from home hero, About, CTA band, 404 and error pages (and removed the unused About CTA band entirely).
- **About page:** "Explore furniture" → "Explore", second button replaced with "Gallery" (smooth-scrolls to `#gallery` with sticky-header offset); removed "Find a piece for your home" CTA band; the three-paragraph story now sits left with a "What guides our work" guide panel (sticky on desktop) aligned on its right; guide rows have subtle hover.
- **Footer:** "Browse furniture" moved directly below the logo/tagline in the brand column; Contact button removed; footer keeps Explore and Start a conversation columns.
- **Contact page:** single centred column (max 720px) — heading, contact details/WhatsApp, form card and FAQs all centred; form card heading centred, inputs remain left-aligned inside for usability.
- **Verification:** build passes; headless checks at 360/768/1440 confirm centred header nav (centre 713 vs 713 at 1440), 11.52px step/footer labels, zero card borders, zero eyebrows, logo PNG loaded with no border/radius/shadow, About guides right of story at desktop and stacked on mobile, contact column centred; no overflow or console errors; nav underline animates 0 → 43px on hover; Gallery anchor lands at 84px below viewport top (clear of sticky header).

## 8. Legal / help pages, footer categories, sliding header bar, contrast
- **Should the site have Terms & Privacy?** Yes — it collects names, phone numbers, optional emails and delivery addresses through the order/contact forms and stores them in MongoDB, so it needs a privacy notice and basic storefront terms before real customers use it. Added dedicated pages:
  - `/terms` — Terms & Conditions (using the site, products/prices, placing an order, payment on delivery, delivery, returns, content, third-party services, changes, contact).
  - `/privacy` — Privacy Policy (what is collected, how it is used, where it is stored including localStorage cart/admin cookie/Google Fonts/hosting, retention, choices, security, changes, contact).
  - `/faqs` — complete site FAQ grouped into Orders & payment, Delivery, Products & sizing, Returns & support (all 10 questions, anchored to the same `lib/config.js` FAQ source).
  - `/shipping` — Shipping & Delivery; `/returns` — Returns & Refunds (factual pages built only from existing order/phone-confirmation/pay-on-delivery/contact statements; no invented timeframes, fees or guarantees).
  - All page copy lives in `lib/pages.js`; new `components/StaticPage.jsx` renders legal/help pages in a centred 800px reading column. Legal pages include a "Last updated: 24 December 2026" line. **Before launch:** have a professional review Terms/Privacy and fill in the legal entity name, address and contact email in `/admin`; these pages intentionally avoid inventing a legal entity or jurisdiction.
- **Header stays 4 links:** Home / Shop / About / Contact only; legal/help pages are not in the header.
- **Footer categories:** rebuilt footer columns as **Explore** (Home, Shop, About, Contact), **Help** (FAQs, Shipping & Delivery, Returns & Refunds), **Legal** (Terms & Conditions, Privacy Policy); brand column keeps logo/tagline + Browse furniture below tagline; no Contact CTA button.
- **Header sliding bar:** added a single active-page indicator under the centred nav. Clicking another page slides the bar from the old link's position/width to the new one with a 550ms `cubic-bezier(0.66, 0, 0.34, 1)` transition (travels across whichever links sit in between), while non-active links keep the tsifrix growing-underline hover. Position survives route remounts via a module-level cache, updates on resize/font load, hides on pages that are not one of the four header tabs (e.g. `/faqs`). Verified sampling: 150px → 146 → 128 → 17 → 0px during About → Home click.
- **Text contrast brightened:** darkened `--muted` to `#3d332c` (used for body leads, descriptions, helper text) and brightened footer text colours (tagline/contact/links/copy to 92–94% cream, copyright to 86%); footer column headings use brand-300 `#f5b79a` at 11.52px on ink (contrast > 10:1).
- **FAQ count:** added two more factual questions ("Can I change my order before placing it?", "What happens after I place an order?") — 10 FAQs total shared across home, contact, item and `/faqs`.
- **Verification:** `npm run build` passes; new routes return 200 with correct titles/metadata; 360/1440 checks show no overflow, 10 FAQ details on `/faqs`, 3 footer groups with all new links, indicator at expected link positions after navigation, and no console errors.

## 9. Rate limiting (MongoDB TTL collection)
- `lib/rate-limit.js`: fixed-window limiter stored in MongoDB `rate_limits` collection with TTL index `rate_limits_ttl_idx` on `{ expiresAt: 1 }` (`expireAfterSeconds: 0`). Counts use an atomic `findOneAndUpdate` `$inc` upsert (with one retry on concurrent upsert duplicate-key), keyed by limiter name + client IP + time bucket.
- Client IP: verified Vercel docs (request-headers, last updated Nov 20 2026) — Vercel overwrites `x-forwarded-for` with the public client IP and does not forward external IPs; `x-vercel-forwarded-for` is identical and survives a proxy in front of Vercel. Logic prefers `x-vercel-forwarded-for`, falls back to the first `x-forwarded-for` hop, sanitizes to IP characters, else `local`.
- Applied to `POST /api/login` (10/10 min), `POST /api/orders` (20/10 min), `POST /api/upload` (20/10 min, admin-only). Rejections return 429 with `Retry-After` seconds.
- Removed the in-memory `Map` limiter from `lib/auth.js`.
- Failure policy: **fail closed**. If the limiter's DB call fails, return 503 `Service temporarily unavailable. Please try again.` instead of allowing unlimited login attempts/orders/uploads — avoids bypassing brute-force/spam protection during a limiter outage; orders/uploads already require the same database, so availability is not meaningfully reduced. Trade-off documented here: a limiter-only outage blocks submissions rather than silently failing open.
- `tests/rate-limit.test.js`: TTL index, IP header selection/sanitizing, window/limit/Retry-After, atomic parallel increments, and fail-closed test.

## 10. Error handling
- `lib/log.js`: server-only `logError(event, error)` logs structured error name/code/message/full stack; redacts Mongo URI credentials, cookie headers, password/secret/token/session values, emails and phone numbers. Callers never pass request bodies, headers or customer records.
- All API routes (`login`, `content`, `orders`, `upload`, `img`) now catch unexpected errors and return generic `{ error }` JSON with correct status codes (400/401/404/409/413/415/429/503/500); no raw exception messages or stacks reach clients. Login and content PUT now use `readJsonBody` for Content-Type/body-limit validation.
- `/api/img/[id]`: explicit invalid/missing-id check returns JSON 404; DB errors log fully and return generic JSON 503.
- `app/global-error.jsx` added as a generic root error boundary alongside existing generic `app/error.jsx`; neither renders raw error text.
- Upload: early `Content-Length` pre-check (4 MB + multipart overhead) before `formData()`, isolated parse/read errors (400), DB write errors return generic 503 instead of leaking `e.message`.
- `lib/auth.js`: `checkPassword` now requires a string input (rejects `undefined`/non-string).
- `tests/errors.test.js`: log redaction, full-stack metadata, and structured logging tests.

## 9. Form validation + demo photos
- **Name field (all forms):** letters + spaces only. Client filters disallowed characters as you type (numbers and symbols are stripped, spaces collapsed) and validates with Unicode letters regex; server re-validates the same rule in `lib/orders.js` (`Enter your name using letters and spaces only (no numbers or symbols).`).
- **Phone field (all forms):** added country-code dropdown (India +91 default, US/Canada +1, UK +44, Australia +61, UAE +971, Singapore +65). Local number input accepts digits only, max 10 digits, validates exactly 10 digits; payload sends `+<code> <10 digits>` (e.g. `+91 9876543210`). Server `lib/orders.js` validates `^\+[1-9]\d{0,2} \d{10}$`; tests updated and expanded (letters/symbols in name rejected, 11-digit number rejected, missing country code rejected).
- **Email field:** stricter shared client/server regex (requires valid local part + dotted domain + 2+ letter TLD, rejects `bad@`, double dots, etc.), max 120 chars, optional; friendly inline error.
- **Images:** added 14 bundled demo photographs in `public/images/` (Unsplash + one Pexels, credits in `public/images/CREDITS.md`): hero, about/workshop, all 4 product images, and 8 gallery images (up from 4). `lib/config.js` `demoImages` provides fallback URLs; uploaded admin images still override them. `lib/slots.js` gallery slots expanded 4 → 8; Site home/about galleries show all 8; images are optimised JPEGs (~2.3 MB total, lazy-loaded except hero).
- **Verified:** `npm run build` passes, `npm test` → 29/29 pass; browser check at 1440/360 shows 14/14 images loaded on home (no broken images), 9/9 on About, 8 gallery images, no overflow or console errors; form test confirms name/phone filtering, 10-digit validation, country code, strict email error, and `+91 9876543210` payload with idempotency key; server returns 400 for invalid name/phone/email.

## 10. About image + env hygiene
- Replaced the drill/workshop photo used by "Our story" and the About page (`public/images/about.jpg`) with a wooden-furniture interior image (Unsplash `photo-1622372738946-62e02505feb3`); credits updated in `public/images/CREDITS.md`.
- Verified `.env`/`.env.local`/other `.env.*` files are ignored by `.gitignore` (`git check-ignore` passes) and have never been committed; only the blank placeholder template `.env.example` is tracked. `ADMIN_PASSWORD` and `MONGODB_URI` remain only in local `.env.local`.
