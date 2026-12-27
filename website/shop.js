// ওয়েবসাইট ও ল্যান্ডিং পেজ দুটোই এই ফাইল ব্যবহার করে
const C = window.LT_CONFIG, P = window.LT_PRODUCTS;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const en = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const taka = n => '৳' + bn(Number(n).toLocaleString('en-IN'));
const pic = n => 'img/' + n + '.jpg';
const byId = id => P.find(p => p.id === id);
const priceHtml = p => !p.inStock ? 'স্টক শেষ' : p.price ? taka(p.price) + (p.oldPrice ? `<s>${taka(p.oldPrice)}</s>` : '') : 'দাম মেসেজে জানুন';
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('lt-' + k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem('lt-' + k, JSON.stringify(v)) } catch {} }
};

// Meta Pixel: config.js এ pixelId বসালে চালু হয়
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

// দরজা: নতুন কাপড় ভেতরে বসে, পুরোনো পাল্লা খুলে যায়
function doorHtml(img, alt, first) {
  return `<div class="in"><img class="f" src="${pic(img)}" alt="${esc(alt)}"></div>` +
    (first ? '<div class="leaf"><img class="lg" src="img/logo-white.svg" alt=""></div>' : '') +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke" d="M0 17V6.4L100 0V100L0 93.6V83"/></svg>';
}
function openDoor(el, img, alt) {
  const inn = $('.in', el), cur = $('img.f', inn);
  $$('.leaf', el).forEach(l => l.remove());
  const leaf = document.createElement('div'); leaf.className = 'leaf';
  leaf.style.backgroundImage = `url("${cur.currentSrc || cur.src}")`;
  inn.after(leaf);
  cur.src = pic(img); cur.alt = alt;
  const go = () => { swing(leaf) };
  cur.decode ? cur.decode().then(go, go) : go();
}
function swing(leaf) {
  leaf.getBoundingClientRect(); leaf.classList.add('go');
  setTimeout(() => leaf.remove(), 1300);
}

// অর্ডার ফর্ম
const formHtml = () => { const s = store.get('me', {}); return `
  <label for="o-name">আপনার নাম<input id="o-name" autocomplete="name" value="${esc(s.name)}"><span class="err" id="e-name"></span></label>
  <label for="o-phone">মোবাইল নম্বর<input id="o-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(s.phone)}"><span class="err" id="e-phone"></span></label>
  <div class="pick" role="radiogroup" aria-label="এলাকা">
    <label><input type="radio" name="o-area" id="o-in" value="in" ${s.area === 'out' ? '' : 'checked'}>ঢাকার ভেতরে</label>
    <label><input type="radio" name="o-area" id="o-out" value="out" ${s.area === 'out' ? 'checked' : ''}>ঢাকার বাইরে</label></div>
  <label for="o-addr">পুরো ঠিকানা<textarea id="o-addr" autocomplete="street-address" placeholder="বাসা, রোড, এলাকা, জেলা">${esc(s.addr)}</textarea><span class="err" id="e-addr"></span></label>
  <label for="o-note">কিছু বলার থাকলে<input id="o-note" value=""></label>` };
function readForm() {
  const v = { name: $('#o-name').value.trim(), phone: en($('#o-phone').value).replace(/[\s-]/g, '').replace(/^\+?88/, ''), addr: $('#o-addr').value.trim(), area: $('#o-out').checked ? 'out' : 'in' };
  const e = { name: v.name ? '' : 'নাম লিখুন', phone: /^01[3-9]\d{8}$/.test(v.phone) ? '' : '১১ সংখ্যার মোবাইল নম্বর লিখুন, যেমন 017XXXXXXXX', addr: v.addr.length >= 8 ? '' : 'বাসা, রোড ও এলাকা সহ ঠিকানা লিখুন' };
  let bad; for (const k in e) { $('#e-' + k).textContent = e[k]; $('#o-' + k).setAttribute('aria-invalid', !!e[k]); if (e[k] && !bad) bad = k }
  if (bad) { $('#o-' + bad).focus(); return null }
  v.note = $('#o-note').value.trim(); return v;
}
document.addEventListener('input', e => {
  if (/^o-(name|phone|addr|in|out)$/.test(e.target.id)) store.set('me', { name: $('#o-name').value, phone: $('#o-phone').value, addr: $('#o-addr').value, area: $('#o-out').checked ? 'out' : 'in' });
});
const fee = a => a === 'out' ? C.deliveryOutside : C.deliveryInside;
function totals(items, area) {
  const known = items.every(i => i.p.price), sub = items.reduce((s, i) => s + (i.p.price || 0) * i.q, 0), f = fee(area);
  return { known, sub, f, all: sub + (f || 0) };
}
function orderText(items, v) {
  const t = totals(items, v.area);
  return ['আসসালামু আলাইকুম, Luxury Touch থেকে অর্ডার করতে চাই।', '',
    ...items.map(i => `${i.p.code} ${i.p.name} × ${bn(i.q)}${i.p.price ? ' = ' + taka(i.p.price * i.q) : ''}`),
    ...(t.known ? [t.f != null ? `ডেলিভারি ${taka(t.f)}, মোট ${taka(t.all)}` : `মোট ${taka(t.sub)} (ডেলিভারি চার্জ জানাবেন)`] : ['দাম ও ডেলিভারি চার্জ জানাবেন।']), '',
    `নাম: ${v.name}`, `মোবাইল: ${v.phone}`, `এলাকা: ${v.area === 'out' ? 'ঢাকার বাইরে' : 'ঢাকার ভেতরে'}`, `ঠিকানা: ${v.addr}`, ...(v.note ? [`নোট: ${v.note}`] : [])].join('\n');
}
function sendSheet(items, v) {
  const txt = orderText(items, v), u = encodeURIComponent(txt);
  let d = $('#send'); if (!d) { d = document.createElement('dialog'); d.id = 'send'; document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close() }) }
  d.innerHTML = `<div class="sheet"><h2>শেষ ধাপ: অর্ডারটা পাঠিয়ে দিন</h2><p>নিচের যেকোনো একটায় চাপলে মেসেজ তৈরি থাকবে। আপনি শুধু সেন্ড করবেন, আমরা কনফার্ম করব।</p><pre id="o-txt"></pre>
  ${C.whatsapp ? `<a class="btn" data-s href="https://wa.me/${C.whatsapp}?text=${u}" target="_blank" rel="noopener">WhatsApp-এ পাঠান</a>` : ''}
  <a class="btn ${C.whatsapp ? 'line' : ''}" data-s href="https://m.me/${C.messenger}?text=${u}" target="_blank" rel="noopener">Messenger-এ পাঠান</a>
  <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><button class="btn line" id="cp" type="button">মেসেজ কপি করুন</button><a class="btn line" href="tel:${C.phone}">কল ${C.phone}</a></div>
  <button data-x type="button" style="min-height:44px;text-decoration:underline">ফিরে যান</button></div>`;
  $('#o-txt').textContent = txt;
  $('#cp').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(txt); b.textContent = 'কপি হয়েছে' } catch { getSelection().selectAllChildren($('#o-txt')); b.textContent = 'লেখাটা ধরে কপি করুন' } };
  $$('[data-s]', d).forEach(a => a.onclick = () => track('Lead', items));
  track('InitiateCheckout', items); d.showModal(); $('a.btn', d).focus({ focusVisible: false });
}
