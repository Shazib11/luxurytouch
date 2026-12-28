import BN from './i18n.js';
import { path, modelPic, slugify } from './data.js';
export const V = '6'; // raise when shop.css, shop.js or admin files change
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
// Every photo exists in three sizes, so a phone never downloads more than it shows. Zoom opens the full one.
export const pic = (n, w) => /^u_/.test(n) ? `/media/${n}${w ? '-' + w : ''}.jpg` : `/p/${n}${w ? `-${w}.webp` : '.jpg'}`;
const im = (n, a, sizes, o = '') => `<img src="${pic(n, 960)}" srcset="${pic(n, 480)} 480w, ${pic(n, 960)} 960w, ${pic(n)} 1500w" sizes="${sizes}" alt="${esc(a)}" ${o || 'loading="lazy"'} decoding="async">`;
const CARD = '(max-width:700px) 34vw, 24vw';
const T = { Kameez: 1, Orna: 1, Salwar: 1 };

/** Everything a page needs to speak one language. */
export function speak(lang, cat, shelf, origin) {
  const bn = lang === 'bn', t = s => bn ? BN[s] ?? s : s, L = p => (bn ? '/bn' : '') + p || '/';
  const digits = s => bn ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s);
  const taka = n => (bn ? '৳' : 'Tk ') + digits(Number(n).toLocaleString('en-IN'));
  const say = p => { const e = p.en || {}; return bn ? { ...p, url: L(path(p)) } : { ...p, name: e.name || p.name, colour: e.colour || p.colour, desc: e.desc || p.desc, stitch: e.stitch || '', pieces: p.pieces.map((x, i) => ({ img: x.img, t: e.pieces?.[i]?.[0] || x.t, d: e.pieces?.[i]?.[1] || '' })), url: L(path(p)) } };
  const P = shelf['P' + lang] ||= shelf.list.map(say), looks = shelf.looks.map(say), hero = shelf.hero.map(say);
  const price = p => !p.inStock ? t('Sold out') : p.price ? taka(p.price) + (p.oldPrice > p.price ? `<s>${taka(p.oldPrice)}</s>` : '') : t('Message for price');
  return { bn, lang, t, L, digits, taka, P, looks, hero, price, set: cat.set, origin, day: shelf.day, version: shelf.version, raw: shelf.list };
}
const hue = p => slugify(p.en?.colour || p.colour);
export const colours = c => { const m = new Map(); for (const p of c.all || c.P) if (!m.has(hue(p))) m.set(hue(p), p.colour); return m };
const tones = c => { const m = new Map(); for (const p of c.all || c.P) if (!m.has(hue(p))) m.set(hue(p), DOT[hue(p)] || p.tone); return m };
const DOT = { red: '#B3122E', pink: '#E0709A', blue: '#1F62A8', green: '#1F7A4D', black: '#1D1B20', ivory: '#EFE3C4', white: '#FFFFFF', purple: '#5B2A6E', yellow: '#F0C020', orange: '#DD6B20', maroon: '#5C1024', grey: '#8A858E', brown: '#6B4A32' };
const alt = (c, p) => c.bn ? `${p.name}, ${p.colour} থ্রি-পিস` : `${p.name}, ${p.colour.toLowerCase()} three-piece`;
const clip = v => `/media/${v}.mp4`, poster = (v, w = 960) => `/media/u${v.slice(1, 17)}0-${w}.jpg`;
const inside = (c, p) => { const n = p.images.length, v = p.videos?.length; return n > 1 || v ? `<i class="cnt">${v ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z"/></svg>' : ''}${c.bn ? `${c.digits(n)}টি ছবি` : `${n} photos`}${v ? (c.bn ? ' ও ভিডিও' : ' and video') : ''}</i>` : '' };
const card = (c, p, i = 9) => `<a class="card" href="${p.url}" data-c="${hue(p)}" data-id="${esc(p.id)}"><div class="im">${im(p.images[0], alt(c, p), CARD, i > 3 ? '' : 'fetchpriority="auto"')}${p.images[1] ? im(p.images[1], '', CARD) : ''}${p.fresh ? `<i class="new">${c.t('New')}</i>` : ''}${inside(c, p)}</div><div class="tx"><h3>${esc(p.name)}</h3><span class="price">${c.price(p)}</span></div></a>`;
const filter = (c, on) => `<nav id="fl" aria-label="${c.bn ? 'রং ধরে দেখুন' : 'Filter by colour'}"><a href="${c.L('/collection')}" data-c="" ${on ? '' : 'aria-current="true"'}>${c.t('All')}</a>${[...colours(c)].map(([k, n]) => `<a href="${c.L('/colour/' + k)}" data-c="${k}" ${on === k ? 'aria-current="true"' : ''}><i style="background:${esc(tones(c).get(k))}"></i>${esc(n)}</a>`).join('')}</nav>`;
const br = s => s.split('|').join('<br>');

function header(c, o) {
  const m = 'https://m.me/' + c.set.messenger, home = o.path === '/', go = h => (home ? '' : c.L('/')) + '#' + h;
  const links = [[c.L('/collection'), 'Collection'], [go('fabric'), 'The fabric'], [go('how'), 'How to order'], [go('about'), 'About']];
  const other = o.swap || ((c.bn ? '' : '/bn') + (o.path === '/' && !c.bn ? '' : o.path));
  const li = links.map(l => `<a href="${l[0]}">${c.t(l[1])}</a>`).join(''), s = c.set;
  const note = (c.bn ? s.noticeBn || s.noticeEn : s.noticeEn || s.noticeBn) || '', live = note && (!s.noticeUntil || s.noticeUntil > Date.now()) && !o.offer;
  return `${live ? `<p class="note">${esc(note)}</p>` : ''}<header class="hd"><div class="wrap"><nav aria-label="${c.bn ? 'মেনু' : 'Main'}">${li}</nav><button type="button" class="mn" aria-haspopup="dialog"><i></i>${c.t('Menu')}</button>
<a class="lg" href="${c.L('/')}" aria-label="Luxury Touch, ${c.t('Home')}"><img src="/img/logo-white.svg" alt="" width="80" height="78"></a>
<div class="rt"><a class="lang" lang="${c.bn ? 'en' : 'bn'}" hreflang="${c.bn ? 'en' : 'bn'}" href="${other || '/'}">${c.bn ? 'English' : 'বাংলা'}</a><a class="ph" href="tel:${s.phone}">${s.phone}</a>${o.offer ? `<a href="${m}" target="_blank" rel="noopener">${c.t('Message')}</a>` : `<a class="bag" href="${c.L('/bag')}">${c.t('Bag')}<b id="bc">${c.digits(0)}</b></a>`}</div></div></header>
<dialog id="menu" aria-label="${c.t('Menu')}"><button type="button">${c.t('Close')}</button>${links.map((l, i) => `<a style="--d:${(.25 + i * .07).toFixed(2)}s" href="${l[0]}">${c.t(l[1])}</a>`).join('')}<p><a class="tl" href="tel:${s.phone}">${s.phone}</a><a class="tl" href="${m}" target="_blank" rel="noopener">Messenger</a><a class="tl" href="${esc(s.facebook)}" target="_blank" rel="noopener">Facebook</a></p></dialog>`;
}
function footer(c, home) {
  const s = c.set, go = h => (home ? '' : c.L('/')) + '#' + h, t = c.t;
  return `<footer class="ft"><div class="thin"></div><div class="wrap g"><div class="a"><img class="lg" src="/img/logo-white.svg" alt="Luxury Touch" loading="lazy" width="150" height="147"><p>${t('Pakistani three-piece sets for women, from East Baridhara, Dhaka.')}</p></div>
<div><h3>${t('Shop')}</h3><ul><li><a href="${c.L('/collection')}">${t('All designs')}</a></li>${[...colours(c)].slice(0, 5).map(([k, n]) => `<li><a href="${c.L('/colour/' + k)}">${esc(n)}</a></li>`).join('')}</ul></div>
<div><h3>${t('Help')}</h3><ul><li><a href="${go('how')}">${t('How to order')}</a></li><li><a href="https://m.me/${s.messenger}" target="_blank" rel="noopener">${t('Ask a question')}</a></li><li><a href="${go('about')}">${t('About us')}</a></li><li><a href="${c.L('/privacy')}">${t('Privacy')}</a></li></ul></div>
<div class="d"><h3>${t('Contact')}</h3><ul><li><a href="tel:${s.phone}">${s.phone}</a></li>${s.whatsapp ? `<li><a href="https://wa.me/${s.whatsapp}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}<li><a href="${esc(s.facebook)}" target="_blank" rel="noopener">Facebook</a></li></ul></div></div>
<div class="end"><div class="wrap"><span>© ${new Date().getUTCFullYear()} Luxury Touch</span><span>${t('A style for every story')}</span></div></div></footer>`;
}
const store = c => ({ '@type': 'ClothingStore', '@id': c.origin + '/#store', name: 'Luxury Touch', url: c.origin + '/', logo: c.origin + '/img/icon.png', image: c.origin + '/img/og.jpg', telephone: '+88' + c.set.phone, currenciesAccepted: 'BDT', address: { '@type': 'PostalAddress', streetAddress: 'East Baridhara', addressLocality: 'Dhaka', addressCountry: 'BD' }, areaServed: 'Bangladesh', sameAs: [c.set.facebook] });
const crumbs = (c, l) => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: c.origin + u })) });

export function page(c, o) {
  const abs = c.origin + (c.L(o.path) || '/'), en = c.origin + o.path, bn = c.origin + '/bn' + (o.path === '/' ? '' : o.path), img = c.origin + (o.image || '/img/og.jpg');
  const s = c.set, cfg = { lang: c.lang, base: c.bn ? '/bn' : '', phone: s.phone, whatsapp: s.whatsapp, messenger: s.messenger, pixelId: s.pixelId, deliveryInside: s.deliveryInside, deliveryOutside: s.deliveryOutside };
  return `<!DOCTYPE html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
${o.noindex ? '<meta name="robots" content="noindex,follow">' : `<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${abs}"><link rel="alternate" hreflang="en" href="${en}"><link rel="alternate" hreflang="bn" href="${bn}"><link rel="alternate" hreflang="x-default" href="${en}">`}
${o.canonical ? `<link rel="canonical" href="${c.origin + o.canonical}">` : ''}${s.googleVerify ? `<meta name="google-site-verification" content="${esc(s.googleVerify)}">` : ''}
<meta property="og:site_name" content="Luxury Touch"><meta property="og:type" content="${o.product ? 'product' : 'website'}"><meta property="og:locale" content="${c.bn ? 'bn_BD' : 'en_US'}"><meta property="og:url" content="${abs}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:image" content="${img}"><meta name="twitter:card" content="summary_large_image">
${o.product?.price ? `<meta property="product:price:amount" content="${o.product.price}"><meta property="product:price:currency" content="BDT">` : ''}
<meta name="theme-color" content="#0D4435"><link rel="icon" href="/img/icon.png"><link rel="apple-touch-icon" href="/img/icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" as="font" type="font/woff2" href="/fonts/${c.bn ? 'tiro-bangla' : 'marcellus'}.woff2" crossorigin>${o.hero ? `<link rel="preload" as="image" href="${o.hero}" fetchpriority="high">` : ''}
<link rel="stylesheet" href="/shop.css?v=${V}">
${o.ld ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': o.ld })}</script>` : ''}
<script>document.documentElement.classList.add('js');window.LT=${json(cfg)}</script>
</head>
<body class="${[o.inner && 'inner', o.offer && 'offer'].filter(Boolean).join(' ')}">
${header(c, o)}
${o.body}
${footer(c, o.path === '/')}
<div id="toast" role="status"></div>
${c.bn ? `<script src="/bn.js?v=${V}" defer></script>` : ''}<script src="/data.js?lang=${c.lang}&v=${c.version}" defer></script><script src="/shop.js?v=${V}" defer></script>
</body>
</html>`;
}

const steps = c => `<ol><li><i>${c.digits(1)}</i><h3>${c.t('Choose a design')}</h3><p>${c.t('Open it to see the kameez, orna and salwar up close, then add it to your bag.')}</p></li><li><i>${c.digits(2)}</i><h3>${c.t('Add your address')}</h3><p>${c.t('Enter your name, mobile number and address. You do not need an account.')}</p></li><li><i>${c.digits(3)}</i><h3>${c.t('Place the order')}</h3><p>${c.t('Your order is saved with a number. Send it on WhatsApp or Messenger and we reply to confirm the price, stock and delivery.')}</p></li></ol>`;
const proof = c => `<dl class="pf"><div><dd>${c.bn && c.set.followers === '22,000' ? '২২ হাজার' : c.digits(esc(c.set.followers))}</dd><dt>${c.t('Facebook followers')}</dt></div><div><dd>${c.digits(esc(c.set.reviews))} ${c.bn ? 'রিভিউ' : 'reviews'}</dd><dt>${c.t('All of them recommend us')}</dt></div></dl>`;

export function home(c) {
  c = { ...c, all: c.P, P: c.P.slice(0, 24) };
  const t = c.t, m = p => modelPic(p) || p.images[0], cut = p => p.id === 'l' && p.images.some(n => n.startsWith('m_')), one = c.looks[0] || c.P[0];
  const seen = new Set(), folk = [...c.hero, ...c.looks].filter(p => !seen.has(p.id) && seen.add(p.id)), mid = folk.find(cut) || folk[0], side = folk.filter(p => p !== mid).slice(0, 4), hall = [...side.slice(0, side.length >> 1), mid, ...side.slice(side.length >> 1)];
  const date = new Intl.DateTimeFormat(c.bn ? 'bn-BD' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' }).format(Date.now());
  const film = c.all.filter(p => p.videos?.length && p.inStock).slice(0, 4);
  const fab = c.P.map(p => ({ p, img: p.fabric || p.pieces[1]?.img })).filter(f => f.img && f.p.inStock).slice(0, 6), detail = one.pieces[1]?.img || one.pieces[0]?.img || one.images.find(n => n !== m(one)), first = c.P.slice(0, 12);
  const body = `<main id="home">
<section id="hero" class="red"><div class="wrap top"><h1>${t('A style for every story')}</h1><p>${t('Pakistani three-piece sets, in Dhaka')}</p><div class="cta"><a class="btn zari" href="#collection">${t('View the collection')}</a><a class="btn open" href="https://m.me/${c.set.messenger}" target="_blank" rel="noopener">${t('Message us')}</a></div></div>
<div id="hall">${hall.map(p => `<a href="${p.url}" ${p === mid ? 'class="mid"' : ''}><span class="arch">${cut(p) ? `<span class="in cut"><img src="/p/cut_white.webp" alt="${esc(alt(c, p))}" width="1209" height="1500" fetchpriority="high"></span>` : `<span class="in">${im(m(p), alt(c, p), '(max-width:900px) 62vw, 260px', 'fetchpriority="auto"')}</span>`}</span><span class="nm">${esc(p.name)}</span></a>`).join('')}</div></section><div class="paar weave"></div>
<section id="collection" tabindex="-1"><div class="wrap"><div class="hh"><h2>${t('The collection')}</h2>${filter(c)}</div><div class="grid" id="grid" ${c.all.length > 12 ? 'data-part="1"' : ''}>${first.map(p => card(c, p)).join('')}</div>${c.all.length > 12 ? `<p class="more"><a class="btn" href="${c.L('/collection')}">${t('See all the designs')}</a></p>` : ''}</div></section>
<div class="thin"></div><section id="today" class="grn"><div class="wrap"><div class="pics${detail ? '' : ' one'}"><a href="${one.url}">${im(m(one), alt(c, one), '(max-width:860px) 56vw, 30vw')}</a>${detail ? `<a href="${one.url}">${im(detail, '', '(max-width:860px) 36vw, 20vw')}</a>` : ''}</div><div class="tx"><h2>${t("Today's look")}</h2><p class="dt"><time datetime="${new Date(c.day * 864e5).toISOString().slice(0, 10)}">${date}</time></p><h3>${esc(one.name)}</h3><p>${esc(one.desc)}</p><p class="price">${c.price(one)}</p><a class="btn zari" href="${one.url}">${t('View this look')}</a></div></div></section><div class="thin"></div>
${fab.length > 2 ? `<section id="fabric"><div class="wrap"><div class="hh"><h2>${t('The cloth, up close')}</h2><p>${t('Real prints from our sets. Tap one to see the whole dress.')}</p></div><div class="row">${fab.map(f => `<a href="${f.p.url}">${im(f.img, alt(c, f.p), '(max-width:860px) 33vw, 17vw')}<span>${esc(f.p.name)}</span></a>`).join('')}</div></div></section>` : ''}
${film.length ? `<section id="film"><div class="wrap"><div class="hh"><h2>${t('Watch the dresses')}</h2></div><div class="row">${film.map(p => `<figure><video src="${clip(p.videos[0])}" poster="${poster(p.videos[0])}" controls playsinline preload="none" aria-label="${esc(alt(c, p))}"></video><figcaption><a href="${p.url}">${esc(p.name)}</a></figcaption></figure>`).join('')}</div></div></section>` : ''}
<section id="how"><div class="wrap"><div class="hh"><h2>${t('How to order')}</h2></div>${steps(c)}</div></section>
<div class="thin"></div><section id="about" class="red"><div class="wrap"><div class="tx"><h2>${t('From East Baridhara, Dhaka')}</h2><p>${t('Luxury Touch began on Facebook and now has its own website and app. Every photo here is of our own collection.')}</p>${proof(c)}</div><span class="arch"><span class="in cut"><img src="/p/cut_white2.webp" alt="" loading="lazy" width="1312" height="1500"></span></span></div></section>
</main>`;
  return page(c, { path: '/', body, hero: cut(mid) ? '/p/cut_white.webp' : '',
    title: c.bn ? 'Luxury Touch | পাকিস্তানি থ্রি-পিস, ঢাকা' : 'Luxury Touch | Pakistani three-piece dresses in Dhaka',
    desc: c.bn ? `কামিজ, ওড়না আর সালোয়ারসহ পাকিস্তানি থ্রি-পিসের ${c.digits(c.all.length)}টি ডিজাইন। কাপড় কাছ থেকে দেখুন, অনলাইনে অর্ডার করুন। পূর্ব বারিধারা, ঢাকা।` : `Shop ${c.all.length} Pakistani three-piece designs for women, each with kameez, orna and salwar. See the fabric up close and order online from East Baridhara, Dhaka.`,
    ld: [store(c), { '@type': 'WebSite', '@id': c.origin + '/#site', name: 'Luxury Touch', url: c.origin + '/', inLanguage: ['en', 'bn'] }, { '@type': 'ItemList', itemListElement: c.P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: c.origin + p.url, name: p.name })) }] });
}

const PER = 24;
export function collection(c, k, n = 1) {
  const name = k && colours(c).get(k), l = k ? c.P.filter(p => hue(p) === k) : c.P; if (k && !name) return null;
  const pages = Math.ceil(l.length / PER); n = Math.min(Math.max(1, n | 0), pages); const show = l.slice((n - 1) * PER, n * PER);
  const h = k ? c.bn ? `${name} থ্রি-পিস` : `${name} three-piece sets` : c.t('The collection'), base = k ? '/colour/' + k : '/collection', pathTo = base + (n > 1 ? '?page=' + n : '');
  return page(c, { path: pathTo, inner: true, image: pic(l[0].images[0]),
    title: k ? c.bn ? `${name} রঙের পাকিস্তানি থ্রি-পিস, ঢাকা | Luxury Touch` : `${name} Pakistani three-piece dresses in Dhaka | Luxury Touch` : c.bn ? 'পাকিস্তানি থ্রি-পিস, সব ডিজাইন | Luxury Touch' : 'Pakistani three-piece collection, all designs | Luxury Touch',
    desc: c.bn ? `${name ? name + ' রঙের ' : ''}মেয়েদের থ্রি-পিস: ${l.slice(0, 5).map(p => p.name).join(', ')}। কামিজ, ওড়না আর সালোয়ার কাছ থেকে দেখে অর্ডার করুন।` : `${name || 'Women’s'} three-piece sets with kameez, orna and salwar: ${l.slice(0, 5).map(p => p.name).join(', ')}. See each one up close and order online in Dhaka.`,
    ld: [store(c), crumbs(c, [['Luxury Touch', c.L('/')], [c.t('The collection'), c.L('/collection')], ...(k ? [[name, c.L(pathTo)]] : [])]), { '@type': 'ItemList', itemListElement: show.map((p, i) => ({ '@type': 'ListItem', position: (n - 1) * PER + i + 1, url: c.origin + p.url, name: p.name })) }],
    body: `<main id="collection" class="alone"><div class="wrap"><div class="hh"><h1>${esc(h)}</h1>${filter(c, k)}</div><div class="grid" id="grid">${show.map((p, i) => card(c, p, i)).join('')}</div>${n < pages ? `<p class="more"><a class="btn line" id="more" href="${c.L(base)}?page=${n + 1}">${c.t('Show more designs')}</a></p>` : ''}</div></main>` });
}

export function product(c, p) {
  const t = c.t, dis = p.inStock ? '' : 'disabled', ask = encodeURIComponent(c.bn ? `${p.code} ${p.name} ডিজাইনটার ব্যাপারে জানতে চাই।` : `Hello, I have a question about ${p.code} ${p.name}.`);
  const more = [...c.P.filter(x => x.id !== p.id && x.colour === p.colour), ...c.P.filter(x => x.id !== p.id && x.colour !== p.colour)].slice(0, 4), k = hue(p);
  const ld = { '@type': 'Product', '@id': c.origin + p.url + '#product', name: p.name + (c.bn ? ' থ্রি-পিস' : ' three-piece'), sku: p.code, description: p.desc, color: p.colour, category: 'Apparel & Accessories > Clothing > Traditional & Ceremonial Clothing', image: p.images.map(n => c.origin + pic(n)), brand: { '@type': 'Brand', name: 'Luxury Touch' }, url: c.origin + p.url };
  if (p.price) ld.offers = { '@type': 'Offer', price: p.price, priceCurrency: 'BDT', availability: 'https://schema.org/' + (p.inStock ? 'InStock' : 'OutOfStock'), itemCondition: 'https://schema.org/NewCondition', url: c.origin + p.url, seller: { '@id': c.origin + '/#store' } };
  return page(c, { path: path(c.raw.find(x => x.id === p.id)), inner: true, product: p, image: pic(modelPic(p) || p.images[0]), 
    title: c.bn ? `${p.name}, ${p.colour} থ্রি-পিস (${p.code}) | Luxury Touch` : `${p.name}, ${p.colour.toLowerCase()} three-piece (${p.code}) | Luxury Touch`,
    desc: (p.desc + ' ' + (c.bn ? 'কামিজ, ওড়না ও সালোয়ারসহ। অনলাইনে অর্ডার করুন, ঢাকা।' : 'Comes with kameez, orna and salwar. Order online in Dhaka.')),
    ld: [ld, store(c), crumbs(c, [['Luxury Touch', c.L('/')], [p.colour, c.L('/colour/' + k)], [p.name, p.url]])],
    body: `<main id="pd" data-id="${esc(p.id)}"><div class="wrap g"><div class="ph" ${p.images.length + (p.videos?.length || 0) > 1 ? '' : 'style="display:block"'}>${p.images.length + (p.videos?.length || 0) > 1 ? `<div id="th">${p.images.map((n, i) => `<button type="button" aria-pressed="${!i}" aria-label="${c.bn ? 'ছবি' : 'Photo'} ${c.digits(i + 1)}"><img src="${pic(n, 480)}" alt="" width="90" height="120"></button>`).join('')}${(p.videos || []).map(v => `<button type="button" class="v" aria-pressed="false" aria-label="${t('Watch the video')}"><img src="${poster(v, 480)}" alt="" width="90" height="120"></button>`).join('')}</div>` : ''}<div class="big"><div id="gal">${p.images.map((n, i) => `<button type="button" data-s="${pic(n)}" aria-label="${c.bn ? 'ছবি বড় করুন' : 'Enlarge photo'} ${c.digits(i + 1)}">${im(n, alt(c, p), '(max-width:860px) 100vw, 46vw', i ? 'loading="lazy"' : 'fetchpriority="high"')}</button>`).join('')}${(p.videos || []).map(v => `<video src="${clip(v)}" poster="${poster(v)}" controls playsinline preload="none" aria-label="${esc(alt(c, p))}"></video>`).join('')}</div>${p.videos?.length ? `<button type="button" id="vb">${t('Watch the video')}</button>` : ''}<button type="button" id="zb">${t('Zoom')}</button></div>${p.images.length + (p.videos?.length || 0) > 1 ? `<div id="dots">${[...p.images, ...(p.videos || [])].map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>
<div id="inf"><h1>${esc(p.name)}</h1><p class="price">${c.price(p)}</p><p class="ds">${esc(p.desc)}</p><div class="thin"></div>
<dl>${p.pieces.filter(x => x.d).map(x => `<div><dt>${esc(x.t)}</dt><dd>${esc(x.d)}</dd></div>`).join('')}${p.stitch ? `<div><dt>${t('Stitching')}</dt><dd>${esc(p.stitch)}</dd></div>` : ''}<div><dt>${t('Code')}</dt><dd>${esc(p.code)}</dd></div></dl>
<div class="row"><div class="qty"><button type="button" id="q-" aria-label="${t('Fewer')}">–</button><b id="qn">${c.digits(1)}</b><button type="button" id="q+" aria-label="${t('More')}">+</button></div></div>
<div class="row"><button class="btn" id="buy" type="button" ${dis}>${t('Order now')}</button><button class="btn line" id="put" type="button" ${dis}>${t('Add to bag')}</button></div>
<a class="tl" href="https://m.me/${c.set.messenger}?text=${ask}" target="_blank" rel="noopener">${t('Ask about this design')}</a></div></div>
<section id="rel" class="wrap"><div class="hh"><h2>${t('You may also like')}</h2></div><div class="grid">${more.map(x => card(c, x)).join('')}</div></section></main>` });
}
export const bag = c => page(c, { path: '/bag', inner: true, noindex: true, title: c.t('Your bag') + ' | Luxury Touch', desc: c.t('Your bag'), body: '<main id="bg" class="wrap"></main>' });

/** Order page for one design, made for boosted posts. */
export function offer(c, p) {
  const t = c.t, model = modelPic(p) || p.images[0], rest = p.images.filter(n => n !== model), q = x => `/offer?p=${x.code}${c.bn ? '&lang=bn' : ''}`;
  return page(c, { path: '/offer', offer: true, noindex: true, canonical: p.url, product: p, swap: `/offer?p=${p.code}&lang=${c.bn ? 'en' : 'bn'}`, title: `${p.name} | Luxury Touch`, desc: p.desc, image: pic(model), 
    body: `<main id="of" data-id="${esc(p.id)}"><section id="h" class="red"><div class="wrap in2"><div class="t"><h1>${esc(p.name)}</h1><p class="ds">${esc(p.desc)}</p><p class="price">${c.price(p)}</p><a class="btn zari" href="#order">${t('Order this set')}</a></div><span class="arch"><span class="in">${im(model, alt(c, p), '(max-width:860px) 74vw, 470px', 'fetchpriority="high"')}</span></span></div></section><div class="paar weave"></div>
${p.pieces.length || rest.length ? `<section id="ps"><div class="wrap"><div class="hh"><h2>${t('See it up close')}</h2></div><div class="s${p.pieces.length ? '' : ' one'}" id="pg">${p.pieces.length ? p.pieces.map(x => `<figure><div class="im"><button type="button" class="zz" data-s="${pic(x.img)}">${im(x.img, p.name + ' ' + x.t, '(max-width:700px) 80vw, 32vw')}</button></div><h3>${esc(x.t)}</h3>${x.d ? `<p>${esc(x.d)}</p>` : ''}</figure>`).join('') : [model, ...rest].map(n => `<figure><div class="im"><button type="button" class="zz" data-s="${pic(n)}">${im(n, p.name, '(max-width:700px) 80vw, 45vw')}</button></div></figure>`).join('')}</div></div></section>` : ''}
<section id="order"><div class="wrap"><div class="l"><h2>${t('Shall we set one aside for you?')}</h2><p>${t('Enter your name, mobile number and address. Your order gets a number, and you confirm it on WhatsApp or Messenger.')}</p><div id="pr">${proof(c)}</div></div><form class="form" id="f" novalidate></form></div></section>
<section id="ot"><div class="wrap"><h2>${t('Other designs')}</h2><div id="os">${[...c.looks, ...c.P.filter(x => !modelPic(x))].filter(x => x.id !== p.id && x.inStock).slice(0, 24).map(x => `<a href="${q(x)}"><img src="${pic(modelPic(x) || x.images[0], 480)}" alt="" loading="lazy"><span>${esc(x.name)}</span></a>`).join('')}</div></div></section>
<div id="bar"><div><strong>${esc(p.name)}</strong><span>${c.price(p)}</span></div><a class="btn" href="#order">${t('Order')}</a></div></main>` });
}
export function privacy(c) {
  const s = c.set, a = `<a href="https://m.me/${s.messenger}">Messenger</a>`, b = `<a href="tel:${s.phone}">${s.phone}</a>`;
  const x = c.bn ? [['প্রাইভেসি', 'এই পেজ Luxury Touch-এর ওয়েবসাইট আর অ্যান্ড্রয়েড অ্যাপের জন্য। সর্বশেষ হালনাগাদ ২৭ ডিসেম্বর ২০২৬।'],
    ['আপনার ফোনে যা থাকে', 'আপনার ব্যাগ, পছন্দের ডিজাইন, আর ফর্মে লেখা নাম, নম্বর ও ঠিকানা আপনার ফোনে বা ব্রাউজারে রাখা থাকে, যাতে আবার লিখতে না হয়। অ্যাপ বা ব্রাউজারের ডেটা মুছলে এগুলোও মুছে যায়।'],
    ['অর্ডার করলে যা আমরা পাই', 'অর্ডার দিলে আপনার নাম, মোবাইল নম্বর, ঠিকানা, নোট আর বাছাই করা ডিজাইন আমাদের অর্ডারের তালিকায় জমা হয়। অর্ডার নিশ্চিত করা আর পৌঁছে দেওয়ার কাজে এগুলো ব্যবহার করি। ডেলিভারির জন্য কুরিয়ারকে নাম, নম্বর আর ঠিকানা দিতে হয়। এই তথ্য আমরা বিক্রি করি না।'],
    ['কোথায় রাখা হয়', 'ওয়েবসাইট আর অর্ডারের তালিকা Cloudflare-এ রাখা। ভুয়া অর্ডার ঠেকাতে ইন্টারনেট ঠিকানার একটা সাংকেতিক রূপ সর্বোচ্চ এক দিন রাখা হয়। WhatsApp, Messenger বা SMS-এ মেসেজ পাঠালে সেটা তাদের নিজেদের নীতিমালায় চলে।'],
    ['বিজ্ঞাপনের হিসাব', 'ফেসবুক বিজ্ঞাপন কেমন কাজ করছে তা দেখতে ওয়েবসাইটে Meta Pixel ব্যবহার হতে পারে। অ্যাপে এটা নেই।'],
    ['অর্ডারের তথ্য মুছতে চাইলে', `${a}-এ মেসেজ দিন বা ${b} নম্বরে কল করুন। আমরা আপনার অর্ডারের তথ্য মুছে দেব।`]]
    : [['Privacy', 'This covers the Luxury Touch website and Android app. Last updated 27 December 2026.'],
    ['What stays on your phone', 'Your bag, saved designs, and the name, number and address you type are kept on your own phone or browser so you do not have to type them again. Clearing the app or browser data deletes them.'],
    ['What we receive when you order', 'When you place an order, your name, mobile number, address, note and chosen designs are saved in our order list. We use them to confirm and deliver your order. A courier needs your name, number and address to deliver it. We do not sell this information.'],
    ['Where it is kept', 'The website and order list are hosted on Cloudflare. To stop fake orders, a scrambled form of your internet address is kept for up to one day. Messages you send on WhatsApp, Messenger or SMS are handled under their own policies.'],
    ['Measuring adverts', 'The website may use the Meta Pixel to see how well our Facebook adverts work. The app does not.'],
    ['Asking us to delete an order', `Message us on ${a} or call ${b}, and we will delete your order details.`]];
  return page(c, { path: '/privacy', inner: true, title: x[0][0] + ' | Luxury Touch', desc: x[0][1], body: `<main class="wrap plain"><h1>${x[0][0]}</h1><p>${x[0][1]}</p>${x.slice(1).map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}</main>` });
}
export const missing = c => page(c, { path: '/collection', inner: true, noindex: true, title: c.t('We could not find that page') + ' | Luxury Touch', desc: '', body: `<main class="wrap plain"><h1>${c.t('We could not find that page')}</h1><p>${c.t('It may have moved, or the design may have sold out.')}</p><a class="btn" href="${c.L('/collection')}">${c.t('View the collection')}</a></main>` });
export const slim = c => c.P.map(p => ({ id: p.id, code: p.code, name: p.name, price: p.price || null, oldPrice: p.oldPrice || null, inStock: !!p.inStock, img: pic(p.images[0], 480), url: p.url }));
