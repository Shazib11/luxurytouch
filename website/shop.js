// What happens on the page after the server has written it: motion, bag and order form.
const C = window.LT, bnOn = C.lang === 'bn', BN = window.LT_BN || {}, P = window.LT_ITEMS || [];
const t = s => bnOn && BN[s] || s;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const en = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)), dg = s => bnOn ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s);
const taka = n => (bnOn ? '৳' : 'Tk ') + dg(Number(n).toLocaleString('en-IN'));
const byId = id => P.find(p => p.id === id), L = p => C.base + p;
const priceHtml = p => !p.inStock ? t('Sold out') : p.price ? taka(p.price) + (p.oldPrice > p.price ? `<s>${taka(p.oldPrice)}</s>` : '') : t('Message for price');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('lt-' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('lt-' + k, JSON.stringify(v)) } catch {} }
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
// Meta Pixel: runs once its ID is saved in the admin panel
if (C.pixelId) {
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', C.pixelId); fbq('track', 'PageView');
}
const track = (ev, items = []) => {
  if (!window.fbq) return;
  const d = { content_type: 'product', content_ids: items.map(i => i.p.code), contents: items.map(i => ({ id: i.p.code, quantity: i.q })) };
  const v = items.reduce((s, i) => s + (i.p.price || 0) * i.q, 0);
  if (v) Object.assign(d, { value: v, currency: 'BDT' });
  fbq('track', ev, d);
};

// Order form
const formHtml = () => { const s = store.get('me', {}); return `
  <label for="o-name">${t('Your name')}<input id="o-name" autocomplete="name" value="${esc(s.name)}"><span class="err" id="e-name"></span></label>
  <label for="o-phone">${t('Mobile number')}<input id="o-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01712345678" value="${esc(s.phone)}"><span class="err" id="e-phone"></span></label>
  <div class="pick" role="radiogroup" aria-label="${bnOn ? 'ডেলিভারি এলাকা' : 'Delivery area'}">
    <label><input type="radio" name="o-area" id="o-in" value="in" ${s.area === 'out' ? '' : 'checked'}>${t('Inside Dhaka')}</label>
    <label><input type="radio" name="o-area" id="o-out" value="out" ${s.area === 'out' ? 'checked' : ''}>${t('Outside Dhaka')}</label></div>
  <label for="o-addr">${t('Full address')}<textarea id="o-addr" autocomplete="street-address" placeholder="${t('House, road, area, district')}">${esc(s.addr)}</textarea><span class="err" id="e-addr"></span></label>
  <input class="hp" id="o-site" name="site" tabindex="-1" autocomplete="off" aria-hidden="true"><label for="o-note">${t('Note (optional)')}<input id="o-note" value=""></label>` };
function readForm() {
  const v = { name: $('#o-name').value.trim(), phone: en($('#o-phone').value).replace(/[\s-]/g, '').replace(/^\+?88/, ''), addr: $('#o-addr').value.trim(), area: $('#o-out').checked ? 'out' : 'in' };
  const e = { name: v.name ? '' : 'Enter your name', phone: /^01[3-9]\d{8}$/.test(v.phone) ? '' : 'Enter an 11-digit mobile number, like 01712345678', addr: v.addr.length >= 8 ? '' : 'Enter the house, road and area' };
  let bad; for (const k in e) { $('#e-' + k).textContent = t(e[k]); $('#o-' + k).setAttribute('aria-invalid', !!e[k]); if (e[k] && !bad) bad = k }
  if (bad) { $('#o-' + bad).focus(); return null }
  v.note = $('#o-note').value.trim(); return v;
}
document.addEventListener('input', e => {
  if (/^o-(name|phone|addr|in|out)$/.test(e.target.id)) store.set('me', { name: $('#o-name').value, phone: $('#o-phone').value, addr: $('#o-addr').value, area: $('#o-out').checked ? 'out' : 'in' });
});
function totals(items, area) {
  const f = area === 'out' ? C.deliveryOutside : C.deliveryInside, sub = items.reduce((s, i) => s + (i.p.price || 0) * i.q, 0);
  return { known: items.every(i => i.p.price), sub, f, all: sub + (f || 0) };
}
const totalHtml = (items, area) => { const z = totals(items, area); if (z.known && bnOn) return `<b>মোট ${taka(z.all)}</b>${z.f == null ? ', ডেলিভারি চার্জ আলাদা' : `, ডেলিভারি ${taka(z.f)} সহ`}`; return z.known ? `<b>Total ${taka(z.all)}</b>${z.f == null ? ', delivery charged separately' : `, including ${taka(z.f)} delivery`}` : t('We confirm the price and delivery charge in our reply, before you commit.') };
function orderText(items, v, no) {
  const t = totals(items, v.area);
  if (bnOn) return ['আসসালামু আলাইকুম, Luxury Touch থেকে অর্ডার করতে চাই।', ...(no ? [`অর্ডার নম্বর: ${no}`] : []), '', ...items.map(i => `${i.p.code} ${i.p.name} x ${i.q}${i.p.price ? ' = ' + taka(i.p.price * i.q) : ''}`), t.known ? (t.f != null ? `ডেলিভারি ${taka(t.f)}, মোট ${taka(t.all)}` : `মোট ${taka(t.sub)} (ডেলিভারি চার্জ জানাবেন)`) : 'দাম ও ডেলিভারি চার্জ জানাবেন।', '', `নাম: ${v.name}`, `মোবাইল: ${v.phone}`, `এলাকা: ${v.area === 'out' ? 'ঢাকার বাইরে' : 'ঢাকার ভেতরে'}`, `ঠিকানা: ${v.addr}`, ...(v.note ? [`নোট: ${v.note}`] : [])].join('\n');
  return ['Hello Luxury Touch, I would like to order:', ...(no ? [`Order number: ${no}`] : []), '',
    ...items.map(i => `${i.p.code} ${i.p.name} x ${i.q}${i.p.price ? ' = ' + taka(i.p.price * i.q) : ''}`),
    ...(t.known ? [t.f != null ? `Delivery ${taka(t.f)}, total ${taka(t.all)}` : `Total ${taka(t.sub)} (please confirm the delivery charge)`] : ['Please confirm the price and delivery charge.']), '',
    `Name: ${v.name}`, `Mobile: ${v.phone}`, `Area: ${v.area === 'out' ? 'Outside Dhaka' : 'Inside Dhaka'}`, `Address: ${v.addr}`, ...(v.note ? [`Note: ${v.note}`] : [])].join('\n');
}
// Motion. Without IntersectionObserver, or with reduced motion, everything is simply visible.
const seer = 'IntersectionObserver' in window && !calm ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seer.unobserve(e.target) } }), { rootMargin: '0px 0px -7% 0px' }) : null;
function lines(el) { if (!seer) return; el.innerHTML = el.innerHTML.split(/<br\s*\/?>/).map(l => l.replace(/<[^>]+>/g, '').trim().split(/\s+/).map(w => `<span class="w"><span>${w}</span></span>`).join(' ')).join('<br>'); $$('.w>span', el).forEach((s, i) => s.style.setProperty('--d', (i * .09).toFixed(2) + 's')); el.classList.remove('in'); seer.observe(el) }
function fade(list, step = .1, n = 4) { if (seer) list.forEach((el, i) => { el.classList.add('fd'); el.style.setProperty('--d', (i % n * step).toFixed(2) + 's'); seer.observe(el) }) }
function reveal(list, step = .1, n = 4) { if (seer) list.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', (i % n * step).toFixed(2) + 's'); const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.add('in'); io.disconnect() } }, { rootMargin: '0px 0px -7% 0px' }); io.observe(el.parentElement) }) }
function intro(done) {
  let seen; try { seen = sessionStorage.getItem('lt-in2'); sessionStorage.setItem('lt-in2', 1) } catch {}
  const root = document.documentElement; if (calm || seen || !root.classList.contains('pre')) return done(0);
  const d = document.createElement('div'); d.id = 'door';
  d.innerHTML = '<i class="l"><b></b></i><i class="r"><b></b></i>'; document.body.append(d); root.classList.remove('pre'); setTimeout(() => d.remove(), 2300); done(950);
}
// Fine gold dust drifting through the light
function dust(cv) {
  if (calm) return; const x = cv.getContext('2d'); let w, h, on = true, raf = 0; const D = Math.min(devicePixelRatio || 1, 2);
  const N = [...Array(innerWidth < 760 ? 26 : 54)].map(() => ({ x: Math.random(), y: Math.random(), r: .5 + Math.random() * 1.5, s: .00006 + Math.random() * .00016, p: Math.random() * 7 }));
  const fit = () => { w = cv.width = cv.clientWidth * D; h = cv.height = cv.clientHeight * D }; new ResizeObserver(fit).observe(cv);
  const go = t => { raf = 0; if (!on) return; x.clearRect(0, 0, w, h); for (const p of N) { p.y -= p.s * 6; if (p.y < -.02) p.y = 1.02; const a = .5 + .5 * Math.sin(t / 900 + p.p); x.globalAlpha = a * .75; x.fillStyle = '#E8C876'; x.beginPath(); x.arc((p.x + Math.sin(t / 4200 + p.p) * .015) * w, p.y * h, p.r * D, 0, 7); x.fill() } raf = requestAnimationFrame(go) };
  new IntersectionObserver(es => { on = es[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(go) }).observe(cv);
}
// 3D parts load by themselves after the page is readable. Weak phones and data-saver mode keep the plain page.
const lite = !!navigator.connection?.saveData || (navigator.deviceMemory || 4) < 2, scene = () => import('/scene.js?v=4');
const near = (el, f) => { if (!el) return; new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); f() } }, { rootMargin: '350px' }).observe(el) };
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 600);

// Header and menu
const head = $('.hd'); if (head) {
  const note = $('.note'); let last = 0; const on = () => { const y = scrollY; head.classList.toggle('on', y > 60 || document.body.classList.contains('inner')); head.classList.toggle('up', y > 600 && y > last + 2 && !head.contains(document.activeElement)); last = y }; addEventListener('scroll', on, { passive: true }); on();
  const d = $('#menu'); $('.mn').onclick = () => { d.showModal(); $('button', d).focus({ focusVisible: false }) }; d.onclick = e => { if (e.target.closest('a,button')) d.close() };
}

// Bag
let bag = store.get('bag', []).filter(b => b && byId(b.id) && b.q > 0);
const items = () => bag.map(b => ({ p: byId(b.id), q: b.q }));
const save = () => { store.set('bag', bag); const c = $('#bc'); if (c) c.textContent = dg(bag.reduce((s, b) => s + b.q, 0)) };
const add = (id, q) => { const b = bag.find(x => x.id === id); b ? b.q = Math.min(9, b.q + q) : bag.push({ id, q }); save(); track('AddToCart', [{ p: byId(id), q }]) };
let tt; const toast = (m, link) => { const e = $('#toast'); e.innerHTML = `<span>${esc(m)}</span>${link ? `<a class="tl" href="${L('/bag')}">${t('View bag')}</a>` : ''}`; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3800) };
save(); addEventListener('pageshow', e => { if (e.persisted) { bag = store.get('bag', []).filter(b => byId(b.id)); save(); $$('dialog[open]').forEach(d => d.close()) } });
/** The photo travels into the bag, so it is clear where the design went. */
function fly(img) {
  const to = $('.bag b'); if (calm || !img || !to || !img.animate) return; const a = img.getBoundingClientRect(), b = to.getBoundingClientRect(), k = img.cloneNode(); k.className = 'fly'; k.style.cssText = `left:${a.left}px;top:${Math.max(a.top, 0)}px;width:${a.width}px;height:${Math.min(a.height, innerHeight * .8)}px`; document.body.append(k); head.classList.remove('up');
  const h = Math.min(a.height, innerHeight * .8), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - Math.max(a.top, 0) - h / 2;
  k.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35}px,${dy * .1 - 30}px) scale(.42)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.04)`, opacity: .5 }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)' }).onfinish = () => { k.remove(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)', background: '#D3A640' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' }) };
}

// Saving and sending an order
async function place(list, v, btn, source, done) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = t('Saving your order'); let r = {};
  try { const a = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...v, source, site: $('#o-site').value, items: list.map(i => ({ id: i.p.id, q: i.q })) }), signal: AbortSignal.timeout?.(12000) }); r = await a.json() } catch {}
  btn.disabled = false; btn.textContent = old;
  if (r.error === 'stock') return toast(t('One of these designs has just sold out. Remove it and try again.'));
  track(r.no ? 'Purchase' : 'InitiateCheckout', list); if (r.no) done?.(); sheet(list, v, r.no);
}
function sheet(list, v, no) {
  const txt = orderText(list, v, no), u = encodeURIComponent(txt); let d = $('#send'); if (!d) { d = document.createElement('dialog'); d.id = 'send'; d.className = 'sh'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close() }) }
  d.innerHTML = `<div class="sheet">${no ? `<svg class="ok" viewBox="0 0 60 60" aria-hidden="true"><path pathLength="1" d="M30 3a27 27 0 1 1-.1 0"/><path pathLength="1" d="M18 31l9 9 16-19"/></svg>` : ''}<h2>${t(no ? 'Your order is saved. Send it to confirm' : 'Send your order')}</h2>${no ? `<p class="no">${t('Order number')} <b>${dg(no)}</b></p>` : ''}<p>${t('Send this message and we will reply to confirm the price, stock and delivery.')}</p><pre id="o-txt"></pre>
  ${C.whatsapp ? `<a class="btn" data-s href="https://wa.me/${C.whatsapp}?text=${u}" target="_blank" rel="noopener">${t('Send on WhatsApp')}</a>` : ''}
  <a class="btn ${C.whatsapp ? 'line' : ''}" data-s href="https://m.me/${C.messenger}?text=${u}" target="_blank" rel="noopener">${t('Send on Messenger')}</a>
  <div class="two"><button class="btn line" id="cp" type="button">${t('Copy message')}</button><a class="btn line" href="tel:${C.phone}">${t('Call')} ${C.phone}</a></div><button data-x type="button" class="tl mid">${t(no ? 'Close' : 'Go back')}</button></div>`;
  $('#o-txt').textContent = txt;
  $('#cp').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(txt); b.textContent = t('Copied') } catch { getSelection().selectAllChildren($('#o-txt')); b.textContent = t('Select and copy') } };
  $$('[data-s]', d).forEach(a => a.onclick = () => track('Lead', list)); d.showModal(); $('a.btn', d).focus({ focusVisible: false });
}

// The photo you tap becomes the first photo of the next page
$$('.card,#run a').forEach(a => a.addEventListener('click', () => { const i = $('img', a); if (i) i.style.viewTransitionName = 'pic' })); addEventListener('pageshow', e => { if (e.persisted) $$('img').forEach(i => i.style.viewTransitionName = '') });

// Colour filter without leaving the page
const fl = $('#fl'); if (fl) fl.onclick = e => {
  const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || !$('#home') || $('#grid').dataset.part) return; e.preventDefault(); const k = a.dataset.c;
  const run = () => { $$('a', fl).forEach(x => x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')); $$('#grid .card').forEach(c => { c.hidden = !!k && c.dataset.c !== k; $('.im', c).classList.add('in') }) };
  if (!document.startViewTransition || calm) return run(); $$('#grid .card').forEach(c => c.style.viewTransitionName = 'c-' + c.dataset.id); document.startViewTransition(run).finished.finally(() => $$('#grid .card').forEach(c => c.style.viewTransitionName = ''));
};

if ($('#rib') && !calm && !lite) idle(() => scene().then(m => m.ribbon($('#rib'), () => $('.look.on img'))).catch(() => {})); if ($('#dust') && !lite) dust($('#dust'));

if ($('#home')) {
  const K = $$('.look'), B = $$('#lk button'); let at = 0, auto = !calm;
  const look = i => { at = i; K.forEach((e, k) => e.classList.toggle('on', k === i)); B.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); const c = $('#cl'); c.textContent = K[i].dataset.n; c.href = K[i].dataset.u };
  B.forEach((b, i) => b.onclick = () => { auto = false; look(i) });
  if (!calm) K[0]?.classList.remove('on'); const ahead = () => { const i = $('img', K[(at + 1) % K.length]); if (i) i.loading = 'eager' }; setTimeout(ahead, 3500); intro(ms => setTimeout(() => { look(0); lines($('#hero h1')); fade([$('#hero .cta'), $('#cap')], .2) }, ms));
  setInterval(() => { if (auto && !document.hidden && scrollY < innerHeight * .5) { const n = (at + 1) % K.length; if ($('img', K[n]).complete) { look(n); ahead() } else ahead() } }, 7500);
  if (!calm && mouse) $('#hero').addEventListener('pointermove', e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; $('#looks').style.transform = `translate(${x * -16}px,${y * -8}px)`; $('#hero h1').style.transform = `translate(${x * 12}px,${y * 6}px)` });

  let q = 0; const tick = () => { if (!q) q = requestAnimationFrame(() => { q = 0; const r = $('#about').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) $('#about .bgi').style.transform = `translateY(${r.top / innerHeight * -7}%)`; const g = $('#today .big img'), z = g.getBoundingClientRect(); if (z.top < innerHeight && z.bottom > 0) g.style.objectPosition = `50% ${18 + z.top / innerHeight * 16}%` }) };
  if (!calm) addEventListener('scroll', tick, { passive: true }); ring($('#run')); near($('#about'), () => $('#about').classList.add('near'));
  const cv = $('#cloth'), sw = $('#sw'); if (cv) near(cv, () => scene().then(m => { const B = $$('button', sw), set = m.cloth(cv, B[0].dataset.s); if (!set) throw 0; sw.onclick = e => { const b = e.target.closest('button'); if (!b) return; B.forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.dataset.s); $('#su').href = b.dataset.u; cv.setAttribute('aria-label', b.dataset.n) } }).catch(() => { const i = new Image(); i.src = $('#sw button').dataset.s; i.alt = ''; cv.replaceWith(i) }));
  $$('#home h2,#today h3').forEach(lines); reveal([$('#today .big'), $('#today .sml')], .3, 2); fade($$('#today .tx>*:not(h2):not(h3)'), .1, 6); fade($$('#how li'), .15, 3); fade($$('#set .tx>*:not(h2),#about .tx p,#about dl,#about .wrap>img'), .1, 3);
  const old = /^#p-(lt-\d+)/i.exec(location.hash); if (old) location.replace(L('/design/' + old[1])); if (location.hash === '#bag') location.replace(L('/bag'));
}
if ($('#grid')) reveal($$('#grid .im'), .09, 4); if ($('.alone h1')) lines($('.alone h1'));

const pd = $('#pd'); if (pd) {
  const p = byId(pd.dataset.id); let q = 1; const setq = n => { q = Math.max(1, Math.min(9, n)); $('#qn').textContent = dg(q) }, g = $('#gal'); document.getElementById('q-').onclick = () => setq(q - 1); document.getElementById('q+').onclick = () => setq(q + 1);
  const now = () => $$('img', g)[innerWidth > 860 ? 0 : Math.round(g.scrollLeft / g.clientWidth)];
  if (p) { $('#put').onclick = () => { add(p.id, q); fly(now()); toast(t('Added to your bag'), 1) }; $('#buy').onclick = () => { if (!bag.some(b => b.id === p.id)) add(p.id, q); location.href = L('/bag') }; track('ViewContent', [{ p, q: 1 }]) }
  $('img', g).style.viewTransitionName = 'pic'; g.onscroll = () => { const k = Math.round(g.scrollLeft / g.clientWidth); $$('#dots i').forEach((d, i) => d.classList.toggle('on', i === k)) };
  const G = $$('button', g).map(b => b.dataset.s), at = () => innerWidth > 860 ? 0 : Math.round(g.scrollLeft / g.clientWidth);
  g.onclick = e => { const b = e.target.closest('button'); if (b) zoom(G, $$('button', g).indexOf(b)) }; $('#zb').onclick = () => zoom(G, at());
  $('#tb').onclick = () => cloth3d($$('button', g).map(b => b.dataset.t), innerWidth > 860 ? +g.dataset.f || 0 : at());
  if (mouse) { // a gold-rimmed glass over the fabric, showing the full-size photo
    const l = document.createElement('div'); l.id = 'lens'; document.body.append(l); let on = null; const R = 120;
    g.addEventListener('pointermove', e => { const b = e.target.closest('button'); if (!b) return l.classList.remove('on'); const i = $('img', b), r = b.getBoundingClientRect(), z = Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight), w = i.naturalWidth * z, h = i.naturalHeight * z, S = Math.max(2.2, 1700 / w), x = e.clientX - r.left + (w - r.width) * .5, y = e.clientY - r.top + (h - r.height) * .2; if (on !== b) { on = b; l.style.backgroundImage = `url(${b.dataset.s}),url(${b.dataset.t})` } l.style.backgroundSize = `${w * S}px ${h * S}px`; l.style.backgroundPosition = `${R - x * S}px ${R - y * S}px`; l.style.transform = `translate(${e.clientX - R}px,${e.clientY - R}px)`; l.classList.add('on') });
    g.addEventListener('pointerleave', () => l.classList.remove('on')); addEventListener('scroll', () => l.classList.remove('on'), { passive: true });
  }
  lines($('#inf h1')); reveal($$('#rel .im'), .1, 4); reveal($$('#gal button').slice(1), .1, 2); lines($('#rel h2')); fade([...$('#inf').children].slice(1), .07, 9);
}
/** Full-size photo viewer: pinch, wheel, double-tap or the buttons to zoom, drag to move, swipe for the next photo. */
function zoom(list, k = 0) {
  let d = $('#zoom'); if (!d) { d = document.createElement('dialog'); d.id = 'zoom'; document.body.append(d) }
  d.innerHTML = `<div class="z"><img alt="" draggable="false"></div><p>${t('Pinch or double-tap to zoom')}</p><div class="zb">${list.length > 1 ? `<button type="button" data-n="-1" aria-label="${t('Previous photo')}">‹</button><button type="button" data-n="1" aria-label="${t('Next photo')}">›</button>` : ''}<button type="button" data-z="-1" aria-label="${t('Zoom out')}">–</button><button type="button" data-z="1" aria-label="${t('Zoom')}">+</button><button type="button" data-c>${t('Close')}</button></div>`;
  const z = $('.z', d), im = $('img', z), pts = new Map(); let s = 1, x = 0, y = 0, d0 = 0, s0 = 1, mx = 0, my = 0, tap = 0, moved = 0, sx = 0;
  const put = smooth => { const W = z.clientWidth, H = z.clientHeight, r = Math.min(W / (im.naturalWidth || 3), H / (im.naturalHeight || 4)), ox = Math.max(0, (im.naturalWidth * r * s - W) / 2), oy = Math.max(0, (im.naturalHeight * r * s - H) / 2); if (s > 1) { x = Math.max(-ox, Math.min(ox, x)); y = Math.max(-oy, Math.min(oy, y)) } else y = 0; im.style.transition = smooth && !calm ? 'transform .32s cubic-bezier(.2,.8,.2,1)' : 'none'; im.style.transform = `translate(${x}px,${y}px) scale(${s})`; d.classList.toggle('big', s > 1.02) };
  const at = (n, cx, cy, sm) => { const r = z.getBoundingClientRect(), a = cx - r.left - r.width / 2, b = cy - r.top - r.height / 2; n = Math.max(1, Math.min(7, n)); x = a - (a - x) * n / s; y = b - (b - y) * n / s; s = n; if (s === 1) x = y = 0; put(sm) }, mid = (n, sm = 1) => { const r = z.getBoundingClientRect(); at(n, r.left + r.width / 2, r.top + r.height / 2, sm) };
  const show = n => { k = (n + list.length) % list.length; s = 1; x = y = 0; im.src = list[k]; im.classList.remove('in'); im.decode().catch(() => {}).then(() => { im.classList.add('in'); put() }) };
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('c' in b.dataset) d.close(); else if (b.dataset.n) show(k + +b.dataset.n); else mid(s * (b.dataset.z > 0 ? 1.7 : 1 / 1.7)) };
  d.onkeydown = e => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); if (e.key === '+' || e.key === '=') mid(s * 1.5); if (e.key === '-') mid(s / 1.5) };
  z.addEventListener('wheel', e => { e.preventDefault(); at(s * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY) }, { passive: false });
  const two = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2] };
  z.onpointerdown = e => { z.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { [d0, mx, my] = two(); s0 = s } else { moved = 0; sx = e.clientX } };
  z.onpointermove = e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 2) { const [q, a, b] = two(); x += a - mx; y += b - my; mx = a; my = b; at(s0 * q / d0, a, b) } else { x += dx; if (s > 1) y += dy; put() } };
  z.onpointerup = z.onpointercancel = e => { if (!pts.delete(e.pointerId) || pts.size) return; if (moved < 9) { const n = performance.now(); if (n - tap < 320) { at(s > 1.05 ? 1 : 2.8, e.clientX, e.clientY, 1); tap = 0 } else tap = n } else if (s <= 1.02) { const w = e.clientX - sx; if (Math.abs(w) > 60 && list.length > 1) show(k + (w < 0 ? 1 : -1)); else { x = 0; put(1) } } };
  d.showModal(); show(k); $('[data-c]', d).focus({ focusVisible: false });
}
/** One design's photos on the 3D cloth. */
function cloth3d(list, k) {
  let d = $('#c3'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'c3'; d.innerHTML = `<canvas tabindex="0" role="img" aria-label="${t('See the fabric in 3D')}"></canvas><p>${t('Drag to turn the cloth')}</p><div class="th">${list.map((s, i) => `<button type="button" aria-pressed="${i === k}" data-s="${s}"><img src="${s.replace('-960', '-480')}" alt=""></button>`).join('')}</div><button type="button" class="x">${t('Close')}</button>`;
  document.body.append(d); d.showModal(); $('.x', d).onclick = () => d.close(); d.onclose = () => d.remove();
  scene().then(m => { const set = m.cloth($('canvas', d), list[k]); if (!set) throw 0; $('.th', d).onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('.th button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.dataset.s) } }).catch(() => { d.close(); zoom([list[k].replace(/-960\.\w+$/, '.jpg')]) });
}
/** The showroom: the models stand in a circle that is turned by hand. */
function ring(sec) {
  const tr = $('.track', sec), A = $$('a', tr), n = A.length, stage = $('.stage', sec); if (calm || n < 5) return; sec.classList.add('ring');
  let a = 0, v = 0, drag = 0, px = 0, far = 0, on = false, raf = 0, last = 0, R = 0, aim = null; const st = 360 / n;
  const fit = () => { const w = A[0].offsetWidth; R = Math.max(w * .62, w / 2 / Math.tan(Math.PI / n) * (innerWidth > 700 ? 1.3 : 1.13)); A.forEach((e, i) => e.style.transform = `rotateY(${i * st}deg) translateZ(${R}px)`); draw() };
  const draw = () => { tr.style.transform = `translateZ(${-R}px) rotateX(-3deg) rotateY(${a}deg)`; A.forEach((e, i) => { const c = Math.cos((a + i * st) * Math.PI / 180); e.style.setProperty('--dim', c > .97 ? 0 : (.12 + (1 - c) * .4).toFixed(3)); e.style.pointerEvents = c > .35 ? '' : 'none' }) };
  const go = ms => { raf = 0; if (!on) return; raf = requestAnimationFrame(go); const dt = Math.min(50, ms - last) / 1000; last = ms; if (!drag) { if (aim !== null) { a += (aim - a) * .09; if (Math.abs(aim - a) < .1) aim = null } else { a += v * dt; v += (-5 - v) * .03 } } draw() };
  stage.onpointerdown = e => { if (e.button) return; drag = 1; aim = null; px = e.clientX; far = 0 }; addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - px; px = e.clientX; far += Math.abs(d); const k = 57.3 / R * .9; a += d * k; v = v * .6 + d * k * 60 * .4 }, { passive: true });
  const up = () => { drag = 0; v = Math.max(-260, Math.min(260, v)) }; addEventListener('pointerup', up); addEventListener('pointercancel', up); stage.addEventListener('click', e => { if (far > 8) { e.preventDefault(); e.stopPropagation() } }, true); stage.ondragstart = () => false;
  tr.addEventListener('focusin', e => { const i = A.indexOf(e.target.closest('a')); if (i >= 0 && e.target.matches(':focus-visible')) { const g = -i * st; aim = g + Math.round((a - g) / 360) * 360 } });
  new ResizeObserver(fit).observe(stage); new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(go) } }).observe(stage);
}
// Cards lean towards the pointer
if (mouse && !calm) document.addEventListener('pointermove', e => { const c = e.target.closest?.('.grid .card'); if (document._c && document._c !== c) document._c.style.transform = ''; document._c = c; if (!c) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${y * -6}deg)`; c.style.setProperty('--gx', 50 + x * 90 + '%'); c.style.setProperty('--gy', 50 + y * 90 + '%') }, { passive: true });

const bg = $('#bg'); if (bg) {
  const view = () => {
    if (!bag.length) { bg.innerHTML = `<h1>${t('Your bag is empty')}</h1><p style="margin-bottom:26px">${t('Add a design you like and it will be here.')}</p><a class="btn" href="${L('/collection')}">${t('View the collection')}</a>`; return }
    bg.innerHTML = `<h1>${t('Your bag')}</h1><div class="g"><div id="its"></div><form class="form" novalidate><h2 style="font-size:36px">${t('Where should we send it?')}</h2>${formHtml()}<button class="btn">${t('Place order')}</button></form></div>`;
    const list = () => { $('#its').innerHTML = items().map(({ p, q }) => `<div class="it"><a href="${p.url}"><img src="${p.img}" alt="${esc(p.name)}"></a><div><h3>${esc(p.name)}</h3><span class="price">${priceHtml(p)}</span><div class="rw"><div class="qty"><button type="button" data-d="-1" data-id="${p.id}" aria-label="${t('Fewer')}">–</button><b>${dg(q)}</b><button type="button" data-d="1" data-id="${p.id}" aria-label="${t('More')}">+</button></div><button type="button" class="tl" data-rm="${p.id}" style="text-decoration:underline">${t('Remove')}</button></div></div></div>`).join('') + `<p id="sum">${totalHtml(items(), $('#o-out').checked ? 'out' : 'in')}</p>` };
    list(); $('#its').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.rm) bag = bag.filter(x => x.id !== b.dataset.rm); else { const x = bag.find(x => x.id === b.dataset.id); x.q = Math.max(1, Math.min(9, x.q + +b.dataset.d)) } save(); bag.length ? list() : view() };
    $$('[name=o-area]').forEach(r => r.onchange = list); $('form', bg).onsubmit = e => { e.preventDefault(); const v = readForm(); if (v) place(items(), v, $('form .btn', bg), 'site', () => { bag = []; save(); view() }) };
  };
  view(); lines($('h1', bg));
}

const of = $('#of'); if (of) {
  const p = byId(of.dataset.id); let q = 1;
  $('#f').innerHTML = `<div class="qrow"><b>${t('Quantity')}</b><div class="qty"><button type="button" id="qm" aria-label="${t('Fewer')}">–</button><b id="qn">${dg(1)}</b><button type="button" id="qp" aria-label="${t('More')}">+</button></div></div>${formHtml()}<p id="tot"></p><button class="btn" id="go">${t('Place order')}</button>`;
  const tot = () => { $('#qn').textContent = dg(q); $('#tot').innerHTML = totalHtml([{ p, q }], $('#o-out').checked ? 'out' : 'in') }; tot(); $('#go').disabled = !p.inStock;
  $('#qm').onclick = () => { q = Math.max(1, q - 1); tot() }; $('#qp').onclick = () => { q = Math.min(9, q + 1); tot() }; $$('[name=o-area]').forEach(r => r.onchange = tot);
  $('#f').onsubmit = e => { e.preventDefault(); const v = readForm(); if (v) place([{ p, q }], v, $('#go'), 'offer') };
  $('#pg')?.addEventListener('click', e => { const b = e.target.closest('.zz'), l = $$('#pg .zz'); if (b) zoom(l.map(x => x.dataset.s), l.indexOf(b)) }); lines($('#h h1')); $$('#of h2').forEach(lines); fade($$('#h .t>*:not(h1)'), .12, 4); reveal($$('#pg .im'), .13, 3); track('ViewContent', [{ p, q: 1 }]);
  const seen = new Set(), io = new IntersectionObserver(es => { es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)); $('#bar').classList.toggle('off', seen.size > 0) }, { rootMargin: '-10% 0px' }); io.observe($('#order')); io.observe($('#h .btn'));
}

// Long collections: the next designs arrive as you reach the end
{ let busy = false; const next = async () => {
  const a = $('#more'); if (!a || busy) return; busy = true; const was = a.textContent; a.textContent = t('Loading');
  try { const d = new DOMParser().parseFromString(await (await fetch(a.href)).text(), 'text/html'), n = [...d.querySelectorAll('#grid .card')], b = d.querySelector('#more'); n.forEach(x => $('.im', x)?.classList.add('in')); $('#grid').append(...n); if (b) { a.href = b.href; a.textContent = was; eye.unobserve(a); eye.observe(a) } else a.parentNode.remove() } catch { a.textContent = was } busy = false };
  const eye = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) next() }, { rootMargin: '900px 0px' });
  if ($('#more')) { $('#more').onclick = e => { e.preventDefault(); next() }; eye.observe($('#more')) } }
