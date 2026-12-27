// Private admin page: orders, designs, settings
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app'), DAY = 864e5, dh = t => new Date(t + 6 * 36e5).toISOString().slice(0, 10); // Dhaka date
const when = t => new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' }).format(t) + ', ' + new Intl.DateTimeFormat('bn-BD', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' }).format(t), dayName = t => new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' }).format(t);
const taka = n => '৳' + Number(n).toLocaleString('en-IN'), pic = n => (/^u_/.test(n) ? '/media/' : '/img/') + n + '.jpg';
let D, tab = 'orders', filt = 'open', timer, sayT, last = 0, dirty = false;
const say = (m, bad) => { const e = $('#say'); e.textContent = m; e.className = 'on' + (bad ? ' bad' : ''); clearTimeout(sayT); sayT = setTimeout(() => e.className = '', bad ? 6000 : 3000) };
const WHY = { often: 'অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।', wrong: 'পাসওয়ার্ড মেলেনি।', key: 'এই লিংকটা ঠিক নয়। পুরো লিংকটা কপি করে আবার খুলুন।', done: 'পাসওয়ার্ড আগেই দেওয়া হয়েছে। লগইন করুন।', form: 'নাম, রং আর অন্তত একটা ছবি দিন।', phone: '১১ সংখ্যার মোবাইল নম্বর দিন।', size: 'ছবিটা অনেক বড়।', type: 'এই ছবিটা খোলা গেল না।' };
async function api(a, o, raw) {
  const r = await fetch('/api/admin/' + a, o === undefined ? {} : { method: 'POST', headers: { 'content-type': raw ? 'image/jpeg' : 'application/json' }, body: raw ? o : JSON.stringify(o) }).catch(() => { throw new Error('ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।') });
  const j = await r.json().catch(() => ({})); if (r.status === 401) { clearInterval(timer); start(); throw new Error('আবার লগইন করুন।') } if (!r.ok) throw new Error(WHY[j.error] || 'কাজটা হয়নি। আবার চেষ্টা করুন।'); return j;
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function lock(pw, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 400000 }, k, 256)) }
const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));

async function start() {
  try { await open_() } catch { gate() }
}
async function open_() { const r = await fetch('/api/admin/all'); if (r.status === 401) return gate(); if (!r.ok) throw 0; D = await r.json(); last = D.orders[0]?.id || 0; draw(); clearInterval(timer); timer = setInterval(poll, 30000) }
async function gate() {
  const s = await fetch('/api/admin/state').then(r => r.json()).catch(() => null), key = /setup=([\w-]+)/.exec(location.hash)?.[1], make = s?.setup && key;
  app.innerHTML = `<div class="gate"><form><img src="/img/logo-white.svg" alt="Luxury Touch"><h1>${make ? 'নিজের পাসওয়ার্ড দিন' : 'অ্যাডমিন লগইন'}</h1>${!s ? '<p>সার্ভারের সঙ্গে যোগাযোগ হচ্ছে না। একটু পরে আবার খুলুন।</p>' : !s.ready && !make ? '<p>প্রথমবার পাসওয়ার্ড দেওয়ার জন্য আপনাকে পাঠানো লিংকটা খুলুন।</p>' : `<label>পাসওয়ার্ড<input type="password" id="pw" autocomplete="${make ? 'new' : 'current'}-password" required minlength="${make ? 10 : 1}">${make ? '<small>কমপক্ষে ১০ অক্ষর। এমন কিছু দিন যা অন্য কোথাও ব্যবহার করেন না।</small>' : ''}</label>${make ? '<label>আবার লিখুন<input type="password" id="pw2" autocomplete="new-password" required></label>' : ''}<p class="err" role="alert"></p><button class="b">${make ? 'পাসওয়ার্ড সেভ করুন' : 'লগইন'}</button>`}</form></div>`;
  $('form').onsubmit = async e => {
    e.preventDefault(); const b = $('.b'), er = $('.err'), pw = $('#pw').value; er.textContent = ''; if (make && pw !== $('#pw2').value) return er.textContent = 'দুটো পাসওয়ার্ড এক হয়নি।'; b.disabled = true;
    try { if (make) { const salt = newSalt(); await api('setup', { key, salt, hash: await lock(pw, salt) }) ; history.replaceState(null, '', '/admin') } else await api('login', { hash: await lock(pw, s.salt) }); await open_() } catch (x) { er.textContent = x.message; b.disabled = false }
  };
}
async function poll() { try { const n = await api('new'); D.fresh = n.n; const b = $('.top b'); if (b) { b.textContent = n.n; b.hidden = !n.n } document.title = (n.n ? `(${n.n}) ` : '') + 'Luxury Touch অ্যাডমিন'; if ((n.last || 0) > last) { last = n.last; say('নতুন অর্ডার এসেছে'); beep(); if (tab === 'orders' && !document.activeElement?.matches('input')) { D = await api('all'); draw() } } } catch {} }
function beep() { try { const c = new AudioContext(), g = c.createGain(); g.connect(c.destination); [880, 1175].forEach((f, i) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(g); o.start(c.currentTime + i * .18); o.stop(c.currentTime + i * .18 + .16) }); g.gain.value = .12 } catch {} }

const NAV = { orders: 'অর্ডার', designs: 'ডিজাইন', settings: 'সেটিংস' };
function draw() {
  dirty = false; document.title = (D.fresh ? `(${D.fresh}) ` : '') + 'Luxury Touch অ্যাডমিন';
  app.innerHTML = `<div class="top"><img src="/img/logo-white.svg" alt="">${Object.entries(NAV).map(([k, n]) => `<button data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}${k === 'orders' ? `<b ${D.fresh ? '' : 'hidden'}>${D.fresh}</b>` : ''}</button>`).join('')}<a class="go" href="/" target="_blank" rel="noopener">ওয়েবসাইট দেখুন</a><button data-out>লগআউট</button></div><main></main>`;
  $$('[data-t]').forEach(b => b.onclick = async () => { if (dirty && !confirm('সেভ করা হয়নি। তবু চলে যাবেন?')) return; tab = b.dataset.t; draw(); scrollTo(0, 0) });
  $('[data-out]').onclick = async () => { await api('logout', {}).catch(() => {}); clearInterval(timer); gate() };
  ({ orders, designs, settings })[tab]($('main'));
}
const again = async () => { D = await api('all'); last = Math.max(last, D.orders[0]?.id || 0); draw() };

// Orders
const ST = { new: 'নতুন', confirmed: 'নিশ্চিত', sent: 'পাঠানো হয়েছে', done: 'ডেলিভারি হয়েছে', cancelled: 'বাতিল' }, NEXT = { new: ['confirmed', 'নিশ্চিত করুন'], confirmed: ['sent', 'পাঠানো হয়েছে'], sent: ['done', 'ডেলিভারি হয়েছে'] };
function orders(m) {
  const day = dh(D.now), T = D.orders.filter(o => dh(o.created_at) === day), mo = D.orders.filter(o => dh(o.created_at).slice(0, 7) === day.slice(0, 7) && o.status !== 'cancelled');
  const F = { open: ['চলছে', o => ['new', 'confirmed', 'sent'].includes(o.status)], done: ['ডেলিভারি হয়েছে', o => o.status === 'done'], cancelled: ['বাতিল', o => o.status === 'cancelled'], all: ['সব', () => true] }, l = D.orders.filter(F[filt][1]);
  m.innerHTML = `<div class="hd"><h1>অর্ডার</h1></div><div class="sum"><div><b>${D.fresh}</b><span>নতুন, দেখা বাকি</span></div><div><b>${T.length}</b><span>আজকের অর্ডার</span></div><div><b>${mo.length}</b><span>এই মাসে</span></div><div><b>${taka(mo.reduce((s, o) => s + (o.total || 0), 0))}</b><span>এই মাসে, দাম জানা অর্ডার</span></div></div>
  <div class="tabs">${Object.entries(F).map(([k, f]) => `<button data-f="${k}" aria-pressed="${k === filt}">${f[0]} ${D.orders.filter(f[1]).length}</button>`).join('')}</div>
  ${l.map(o => { const txt = `আসসালামু আলাইকুম ${o.name}, Luxury Touch থেকে বলছি। আপনার অর্ডার ${1000 + o.id}: ${o.items.map(i => `${i.code} ${i.name} x ${i.q}`).join(', ')}।${o.total ? ` মোট ${taka(o.total)}।` : ''}`; return `<div class="o ${o.status}" data-id="${o.id}"><div><h3>${esc(o.name)}</h3><p class="no">নম্বর ${1000 + o.id}, ${when(o.created_at)}, ${{ app: 'অ্যাপ', offer: 'বুস্ট পেজ', site: 'ওয়েবসাইট' }[o.source]}</p><p>${esc(o.phone)}</p><p>${esc(o.addr)}</p><p class="h">${o.area === 'out' ? 'ঢাকার বাইরে' : 'ঢাকার ভেতরে'}</p>${o.note ? `<p>নোট: ${esc(o.note)}</p>` : ''}</div>
  <div><ul>${o.items.map(i => `<li>${esc(i.code)} ${esc(i.name)} x ${i.q}${i.price ? ', ' + taka(i.price * i.q) : ''}</li>`).join('')}</ul><strong>${o.total ? 'মোট ' + taka(o.total) : 'দাম জানাতে হবে'}</strong>${o.total ? `<p class="h">${o.fee == null ? 'ডেলিভারি চার্জ আলাদা' : 'ডেলিভারি ' + taka(o.fee) + ' সহ'}</p>` : ''}</div>
  <div class="acts"><a class="b" href="tel:${esc(o.phone)}">কল করুন</a><a class="b l" target="_blank" rel="noopener" href="https://wa.me/88${esc(o.phone)}?text=${encodeURIComponent(txt)}">WhatsApp</a>${NEXT[o.status] ? `<button class="b l" data-n="${NEXT[o.status][0]}">${NEXT[o.status][1]}</button>` : ''}</div>
  <div class="f"><select aria-label="অবস্থা" style="width:auto">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${n}</option>`).join('')}</select><input aria-label="নিজের নোট" placeholder="নিজের জন্য নোট, যেমন কুরিয়ার নম্বর" value="${esc(o.memo)}"><button class="b x" data-d>মুছুন</button></div></div>` }).join('') || '<p class="h">এখানে কোনো অর্ডার নেই। ওয়েবসাইট বা অ্যাপ থেকে অর্ডার এলে এখানে দেখা যাবে।</p>'}`;
  $$('[data-f]', m).forEach(b => b.onclick = () => { filt = b.dataset.f; draw() });
  $$('.o', m).forEach(e => { const o = D.orders.find(o => o.id == e.dataset.id), set = async s => { try { await api('order', { id: o.id, status: s, memo: $('input', e).value }); say('সেভ হয়েছে'); await again() } catch (x) { say(x.message, 1) } };
    $('select', e).onchange = v => set(v.target.value); $('input', e).onchange = async v => { try { await api('order', { id: o.id, status: o.status, memo: v.target.value }); o.memo = v.target.value; say('নোট সেভ হয়েছে') } catch (x) { say(x.message, 1) } };
    const n = $('[data-n]', e); if (n) n.onclick = () => set(n.dataset.n); $('[data-d]', e).onclick = async () => { if (confirm(`অর্ডার ${1000 + o.id} একেবারে মুছে ফেলবেন? আর ফেরত আনা যাবে না।`)) try { await api('order-delete', { id: o.id }); await again() } catch (x) { say(x.message, 1) } } });
}

// Designs
const later = p => p.publish_at > D.now;
function designs(m) {
  m.innerHTML = `<div class="hd"><h1>ডিজাইন</h1><button class="b" id="add">নতুন ডিজাইন যোগ করুন</button></div><p class="h" style="margin-bottom:18px">কোনো ডিজাইনে চাপ দিলে দাম, স্টক, ছবি আর লেখা বদলাতে পারবেন।</p><div class="ps">${D.products.map(p => `<button class="p ${p.hidden ? 'off' : ''}" data-id="${esc(p.id)}"><img src="${pic(p.data.images[0])}" alt="" loading="lazy"><div><b>${esc(p.data.name)}</b><span class="h">${esc(p.data.code)}</span><br><span class="tag ${p.data.price ? '' : 'y'}">${p.data.price ? taka(p.data.price) : 'দাম দেওয়া হয়নি'}</span>${p.data.inStock ? '' : '<span class="tag r">স্টক শেষ</span>'}${p.hidden ? '<span class="tag">লুকানো</span>' : later(p) ? `<span class="tag g">${dayName(p.publish_at)} আসবে</span>` : ''}</div></button>`).join('')}</div>`;
  $('#add').onclick = () => edit(); $$('.p', m).forEach(b => b.onclick = () => edit(D.products.find(p => p.id === b.dataset.id)));
}
const COL = [['লাল', 'Red', '#B3122E'], ['গোলাপি', 'Pink', '#D9698F'], ['নীল', 'Blue', '#1E4F8A'], ['সবুজ', 'Green', '#2F6B4A'], ['কালো', 'Black', '#1D1B20'], ['সাদা', 'White', '#F3F1EC'], ['অফ হোয়াইট', 'Ivory', '#E9DCBC'], ['বেগুনি', 'Purple', '#5B2A6E'], ['হলুদ', 'Yellow', '#D9A514'], ['কমলা', 'Orange', '#C8571B'], ['মেরুন', 'Maroon', '#5C1024'], ['ধূসর', 'Grey', '#77737C'], ['বাদামি', 'Brown', '#6B4A32']];
const PART = [['কামিজ', 'Kameez'], ['ওড়না', 'Orna'], ['সালোয়ার', 'Salwar']];
function edit(p) {
  const d = p ? structuredClone(p.data) : { name: '', colour: '', price: null, oldPrice: null, inStock: true, desc: '', stitch: '', images: [], pieces: [], en: { name: '', colour: '', desc: '', pieces: [] } }, m = $('main');
  const cols = [...COL]; for (const x of D.products) if (!cols.some(c => c[1] === x.data.en.colour && c[0] === x.data.colour)) cols.push([x.data.colour, x.data.en.colour, x.data.tone]);
  const role = {}; d.pieces.forEach((x, i) => { const k = PART.findIndex(q => q[0] === x.t); if (k >= 0) role[x.img] = k }); let model = d.model || d.images.find(n => n.startsWith('m_')) || ''; if (model) role[model] = 'm';
  const extra = d.pieces.filter(x => x.img && !d.images.includes(x.img)).map(x => x.img); d.images.push(...new Set(extra));
  const text = k => { const i = d.pieces.findIndex(x => x.t === PART[k][0]); return [d.pieces[i]?.d || '', d.en.pieces?.[i]?.[1] || ''] };
  m.innerHTML = `<div class="hd"><h1>${p ? esc(d.name) + ' (' + esc(d.code) + ')' : 'নতুন ডিজাইন'}</h1><button class="b l" id="bk">ফিরে যান</button></div><form class="form">
  <fieldset><legend>ছবি</legend><p class="h">প্রথম ছবিটা কভার। প্রতিটি ছবি কীসের তা বেছে দিন। মডেলের ছবি থাকলে সেটা "আজকের লুক"-এ আসতে পারবে।</p><div class="im"></div></fieldset>
  <fieldset><legend>নাম আর রং</legend><div class="two"><label>নাম (বাংলা)<input id="nb" value="${esc(d.name)}" maxlength="60"></label><label>নাম (ইংরেজি)<input id="ne" value="${esc(d.en.name)}" maxlength="60"></label></div><label>রং<select id="co"><option value="">বেছে নিন</option>${cols.map((c, i) => `<option value="${i}" ${c[0] === d.colour && c[1] === d.en.colour ? 'selected' : ''}>${esc(c[0])} / ${esc(c[1])}</option>`).join('')}</select></label>
  <label>বর্ণনা (বাংলা)<textarea id="db" maxlength="500">${esc(d.desc)}</textarea></label><label>বর্ণনা (ইংরেজি)<textarea id="de" maxlength="500">${esc(d.en.desc)}</textarea><small>কাপড়, কাজ, পাড় আর রঙের কথা লিখলে গুগলে খুঁজে পাওয়া সহজ হয়। এক ভাষায় লিখলে অন্যটাতেও সেটাই দেখাবে।</small></label></fieldset>
  <fieldset><legend>দাম আর স্টক</legend><div class="two"><label>দাম (টাকা)<input id="pr" type="number" inputmode="numeric" min="0" value="${d.price ?? ''}"><small>খালি রাখলে "দাম মেসেজে জানুন" দেখাবে</small></label><label>আগের দাম<input id="op" type="number" inputmode="numeric" min="0" value="${d.oldPrice ?? ''}"><small>ছাড় দিলে লিখুন, কাটা দাম হিসেবে দেখাবে</small></label></div><label class="ck"><input type="checkbox" id="is" ${d.inStock ? 'checked' : ''}>স্টকে আছে</label><label class="ck"><input type="checkbox" id="fe" ${d.feature ? 'checked' : ''}>হোম পেজের প্রথম বড় ছবিতে দেখান (মডেলের সুন্দর ছবি থাকলে)</label><label class="ck"><input type="checkbox" id="hi" ${p?.hidden ? 'checked' : ''}>ওয়েবসাইট আর অ্যাপ থেকে লুকিয়ে রাখুন</label></fieldset>
  <fieldset><legend>কবে আসবে</legend><label>তারিখ<input id="at" type="date" value="${p ? later(p) ? dh(p.publish_at) : '' : ''}"><small>খালি রাখলে এখনই আসবে। তারিখ দিলে ওই দিন রাত ১২টায় নিজে থেকেই আসবে।</small></label><button type="button" class="b l" id="nx" style="justify-self:start">পরের খালি দিনে রাখুন</button></fieldset>
  <fieldset><legend>তিন পিসের লেখা</legend>${PART.map((q, k) => `<div class="two"><label>${q[0]} (বাংলা)<input id="b${k}" value="${esc(text(k)[0])}" maxlength="160"></label><label>${q[0]} (ইংরেজি)<input id="e${k}" value="${esc(text(k)[1])}" maxlength="160"></label></div>`).join('')}<div class="two"><label>সেলাই (বাংলা)<input id="sb" value="${esc(d.stitch)}" placeholder="যেমন আনস্টিচ"></label><label>সেলাই (ইংরেজি)<input id="se" value="${esc(d.en.stitch)}" placeholder="Unstitched"></label></div></fieldset>
  <label style="max-width:260px">সাজানোর নম্বর<input id="so" type="number" value="${p?.sort ?? 5}"><small>ছোট নম্বর আগে আসে</small></label>
  <div class="bar"><button class="b" id="sv">সেভ করুন</button>${p ? '<button type="button" class="b x" id="de_">ডিজাইন মুছুন</button>' : ''}</div></form>`;
  scrollTo(0, 0); $('form').oninput = () => dirty = true;
  const box = $('.im'), show = () => {
    box.innerHTML = d.images.map((n, i) => `<div data-i="${i}"><img src="${pic(n)}" alt=""><select aria-label="ছবিটা কীসের"><option value="">অন্য ছবি</option><option value="m" ${role[n] === 'm' ? 'selected' : ''}>মডেল</option>${PART.map((q, k) => `<option value="${k}" ${role[n] === k ? 'selected' : ''}>${q[0]}</option>`).join('')}</select><div class="r"><button type="button" data-m="-1" aria-label="আগে নিন">←</button><button type="button" data-m="1" aria-label="পরে নিন">→</button><button type="button" data-r aria-label="ছবি সরান">✕</button></div></div>`).join('') + (d.images.length < 10 ? '<div class="add">ছবি যোগ করুন<input type="file" accept="image/*" multiple aria-label="ছবি যোগ করুন"></div>' : '');
    const f = $('input', box); if (f) f.onchange = async () => { const l = [...f.files].slice(0, 10 - d.images.length); let k = 0; for (const x of l) { say(`ছবি উঠছে ${++k}/${l.length}`); try { const r = await api('image', await shrink(x), 1); d.images.push(r.name); dirty = true } catch (e) { say(e.message, 1) } } say('ছবি যোগ হয়েছে, এবার সেভ করুন'); show() };
  };
  box.onchange = e => { if (!e.target.matches('select')) return; const n = d.images[e.target.closest('[data-i]').dataset.i], v = e.target.value; for (const k in role) if (String(role[k]) === v && v) delete role[k]; if (v === '') delete role[n]; else role[n] = v === 'm' ? 'm' : +v; show() };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.closest('[data-i]').dataset.i; dirty = true; if ('r' in b.dataset) { delete role[d.images[i]]; d.images.splice(i, 1) } else { const j = i + +b.dataset.m; if (j < 0 || j >= d.images.length) return; [d.images[i], d.images[j]] = [d.images[j], d.images[i]] } show() }; show();
  $('#bk').onclick = () => { if (!dirty || confirm('সেভ করা হয়নি। তবু ফিরে যাবেন?')) draw() };
  $('#nx').onclick = () => { const used = new Set(D.products.filter(later).map(x => dh(x.publish_at))); let t = D.now + DAY; while (used.has(dh(t))) t += DAY; $('#at').value = dh(t); dirty = true; say(dayName(t) + ' ঠিক করা হলো') };
  if (p) $('#de_').onclick = async () => { if (confirm(`${d.name} একেবারে মুছে ফেলবেন? আর ফেরত আনা যাবে না। শুধু সরিয়ে রাখতে চাইলে "লুকিয়ে রাখুন" ব্যবহার করুন।`)) try { await api('product-delete', { id: p.id }); await again() } catch (x) { say(x.message, 1) } };
  $('form').onsubmit = async e => {
    e.preventDefault(); const v = i => $('#' + i).value.trim(), c = cols[v('co')] || []; const inv = Object.fromEntries(Object.entries(role).map(([n, k]) => [k, n])), pb = [], pe = [];
    PART.forEach((q, k) => { const img = inv[k], b = v('b' + k), en = v('e' + k); if (img || b || en) { pb.push({ t: q[0], d: b || en, img: img || d.pieces.find(x => x.t === q[0])?.img || d.images[0] }); pe.push([q[1], en || b]) } });
    const at = v('at') ? Date.parse(v('at') + 'T00:00:00+06:00') : p && !later(p) ? p.publish_at : 0;
    const data = { name: v('nb'), colour: c[0], tone: c[2], price: v('pr'), oldPrice: v('op'), inStock: $('#is').checked, feature: $('#fe').checked, stitch: v('sb'), desc: v('db'), images: d.images, model: inv.m || '', pieces: pb, en: { name: v('ne'), colour: c[1], desc: v('de'), stitch: v('se'), pieces: pe } };
    $('#sv').disabled = true; try { await api('product', { id: p?.id, data, hidden: $('#hi').checked, publish_at: at, sort: v('so') }); say('সেভ হয়েছে। এক মিনিটের মধ্যে ওয়েবসাইটে দেখা যাবে।'); await again() } catch (x) { say(x.message, 1); $('#sv').disabled = false }
  };
}
async function shrink(f) { const b = await createImageBitmap(f).catch(() => { throw new Error(WHY.type) }), k = Math.min(1, 1500 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .84)) }

// Settings
function settings(m) {
  const s = D.set, L = D.products.filter(p => !p.hidden && !later(p) && (p.data.model || p.data.images.some(n => n.startsWith('m_'))));
  m.innerHTML = `<div class="hd"><h1>সেটিংস</h1></div><form class="form"><fieldset><legend>যোগাযোগ</legend><div class="two"><label>মোবাইল নম্বর<input id="phone" value="${esc(s.phone)}" inputmode="tel"></label><label>WhatsApp নম্বর<input id="whatsapp" value="${esc(s.whatsapp)}" inputmode="tel"><small>WhatsApp না থাকলে খালি রাখুন</small></label></div><div class="two"><label>Messenger নাম<input id="messenger" value="${esc(s.messenger)}"></label><label>Facebook পেজ<input id="facebook" value="${esc(s.facebook)}"></label></div></fieldset>
  <fieldset><legend>ডেলিভারি চার্জ</legend><div class="two"><label>ঢাকার ভেতরে<input id="deliveryInside" type="number" min="0" value="${s.deliveryInside ?? ''}"></label><label>ঢাকার বাইরে<input id="deliveryOutside" type="number" min="0" value="${s.deliveryOutside ?? ''}"></label></div></fieldset>
  <fieldset><legend>প্রতিদিন নিজে নিজে বদলানো</legend><label class="ck"><input type="checkbox" id="rotate" ${s.rotate ? 'checked' : ''}>প্রতিদিন কালেকশনের সাজানো বদলাবে</label><label>আজকের লুক<select id="todayId"><option value="">নিজে থেকে প্রতিদিন বদলাবে</option>${L.map(p => `<option value="${esc(p.id)}" ${p.id === s.todayId ? 'selected' : ''}>${esc(p.data.name)}, সব সময় এটাই</option>`).join('')}</select></label></fieldset>
  <fieldset><legend>ওপরের ঘোষণা</legend><label>বাংলা<input id="noticeBn" value="${esc(s.noticeBn)}" maxlength="160" placeholder="যেমন: ঈদ কালেকশন এসে গেছে"></label><label>ইংরেজি<input id="noticeEn" value="${esc(s.noticeEn)}" maxlength="160"></label><label>কবে পর্যন্ত দেখাবে<input id="noticeUntil" type="date" value="${s.noticeUntil ? dh(s.noticeUntil - 1) : ''}"><small>ওই দিনের পর নিজে থেকেই চলে যাবে। খালি রাখলে থাকবে।</small></label></fieldset>
  <fieldset><legend>গুগল আর ফেসবুক</legend><label>Google Search Console কোড<input id="googleVerify" value="${esc(s.googleVerify)}"><small>"HTML tag" পদ্ধতিতে যে কোডটা দেয় সেটা এখানে দিন</small></label><label>Meta Pixel ID<input id="pixelId" value="${esc(s.pixelId)}" inputmode="numeric"></label><div class="two"><label>ফেসবুক ফলোয়ার<input id="followers" value="${esc(s.followers)}"></label><label>রিভিউ সংখ্যা<input id="reviews" value="${esc(s.reviews)}"></label></div></fieldset>
  <div class="bar"><button class="b" id="sv">সেভ করুন</button></div></form>
  <form class="form" id="pwf" style="margin-top:40px"><fieldset><legend>পাসওয়ার্ড বদলান</legend><label>এখনকার পাসওয়ার্ড<input type="password" id="o" autocomplete="current-password" required></label><label>নতুন পাসওয়ার্ড<input type="password" id="n" autocomplete="new-password" minlength="10" required><small>কমপক্ষে ১০ অক্ষর। বদলালে অন্য সব ফোন ও কম্পিউটার থেকে লগআউট হয়ে যাবে।</small></label><button class="b l" style="justify-self:start">পাসওয়ার্ড বদলান</button></fieldset></form>`;
  const f = $('form', m); f.oninput = () => dirty = true;
  f.onsubmit = async e => { e.preventDefault(); const o = {}; $$('[id]', f).forEach(i => { if (i.matches('input,select')) o[i.id] = i.type === 'checkbox' ? i.checked : i.value }); o.noticeUntil = o.noticeUntil ? Date.parse(o.noticeUntil + 'T00:00:00+06:00') + DAY : 0; try { const r = await api('settings', o); D.set = r.set; say('সেভ হয়েছে'); draw() } catch (x) { say(x.message, 1) } };
  $('#pwf').onsubmit = async e => { e.preventDefault(); try { const st = await api('state'), salt = newSalt(); await api('password', { old: await lock($('#o').value, st.salt), salt, hash: await lock($('#n').value, salt) }); say('পাসওয়ার্ড বদলানো হয়েছে'); draw() } catch (x) { say(x.message, 1) } };
}
start();
