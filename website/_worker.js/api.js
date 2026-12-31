// Orders from the website and app, and the private side used by /admin.
import { load, forget, DEFAULTS, path } from './data.js';
import { status, connect, disconnect, toggle, sync } from './fb.js';
import { queue, count, VID } from './studio.js';
const enc = new TextEncoder();
export const reply = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { const x = enc.encode(a), y = enc.encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y) };
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
const num = (v, max = 1e6) => { const n = Math.round(Number(v)); return v === '' || v == null || !Number.isFinite(n) || n < 0 || n > max ? null : n };
const setting = async (env, k) => (await env.DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first())?.v;
const put = (env, k, v) => env.DB.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, v);
async function body(req, max = 20000) {
  if (+(req.headers.get('content-length') || 0) > max) throw 413; const t = await req.text(); if (t.length > max) throw 413;
  try { const o = JSON.parse(t); if (o && typeof o === 'object' && !Array.isArray(o)) return o } catch {} throw 400;
}
/** True once this visitor has done something too often. Addresses are stored scrambled and dropped after a day. */
async function often(req, env, what, max, ms) {
  const now = Date.now(), k = what + (await sha((req.headers.get('cf-connecting-ip') || 'local') + Math.floor(now / 864e5) + 'lt')).slice(0, 24);
  const [, c] = await env.DB.batch([env.DB.prepare('DELETE FROM hits WHERE t<?').bind(now - 864e5), env.DB.prepare('SELECT count(*) n FROM hits WHERE k=? AND t>?').bind(k, now - ms)]);
  if (c.results[0].n >= max) return true; await env.DB.prepare('INSERT INTO hits(k,t) VALUES(?,?)').bind(k, now).run(); return false;
}

export async function order(req, env) {
  const b = await body(req, 6000); if (b.site) return reply({ ok: true, no: 0 }); // filled only by robots
  const v = { name: str(b.name, 80), phone: str(b.phone, 20).replace(/[\s-]/g, '').replace(/^\+?88/, ''), addr: str(b.addr, 400), note: str(b.note, 300), area: b.area === 'out' ? 'out' : 'in' };
  if (!v.name || !/^01[3-9]\d{8}$/.test(v.phone) || v.addr.length < 8 || !Array.isArray(b.items) || !b.items.length || b.items.length > 40) return reply({ error: 'form' }, 400);
  const cat = await load(env), now = Date.now(), items = [];
  for (const i of b.items) { const r = cat.rows.find(r => r.id === String(i?.id)), q = Math.floor(Number(i?.q)); if (!r || r.hidden || r.publish_at > now || !r.data.inStock) return reply({ error: 'stock', id: str(i?.id, 40) }, 409); if (!(q >= 1 && q <= 9)) return reply({ error: 'form' }, 400); items.push({ id: r.id, code: r.data.code, name: r.data.name, q, price: r.data.price || null }) }
  if (await often(req, env, 'o', 8, 36e5)) return reply({ error: 'often' }, 429);
  const fee = v.area === 'out' ? cat.set.deliveryOutside : cat.set.deliveryInside, known = items.every(i => i.price), total = known ? items.reduce((s, i) => s + i.price * i.q, 0) + (fee || 0) : null;
  const r = await env.DB.prepare("INSERT INTO orders(created_at,status,name,phone,area,addr,note,items,fee,total,source,memo) VALUES(?,'new',?,?,?,?,?,?,?,?,?,'')").bind(now, v.name, v.phone, v.area, v.addr, v.note, JSON.stringify(items), fee, total, ['app', 'offer', 'site'].includes(b.source) ? b.source : 'site').run();
  return reply({ ok: true, no: 1000 + r.meta.last_row_id, total, fee });
}

const cookie = (v, age) => `__Host-lt=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const token = req => /(?:^|;\s*)__Host-lt=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1];
async function enter(env) { const t = random(32), now = Date.now(); await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires<?').bind(now), env.DB.prepare('INSERT INTO sessions(hash,expires) VALUES(?,?)').bind(await sha(t), now + 30 * 864e5)]); return reply({ ok: true }, 200, { 'set-cookie': cookie(t, 2592000) }) }

const IMG = /^(u_[0-9a-f]{16}|[a-z]_[a-z0-9]{1,20})$/;
function clean(d) {
  const images = (Array.isArray(d.images) ? d.images : []).map(String).filter(n => IMG.test(n)).slice(0, 12), e = d.en || {};
  const p = { name: str(d.name, 60), colour: str(d.colour, 30), tone: /^#[0-9a-f]{6}$/i.test(d.tone) ? d.tone : '#17161A', price: num(d.price) || null, oldPrice: num(d.oldPrice) || null, inStock: !!d.inStock, feature: !!d.feature, stitch: str(d.stitch, 120), desc: str(d.desc, 500), images, model: images.includes(d.model) ? d.model : '',
    videos: (Array.isArray(d.videos) ? d.videos : []).map(String).filter(n => VID.test(n)).slice(0, 2), fb: /^https:\/\/www\.facebook\.com\//.test(d.fb) ? str(d.fb, 300) : '',
    pieces: (Array.isArray(d.pieces) ? d.pieces : []).slice(0, 4).map(x => ({ t: str(x.t, 30), d: str(x.d, 160), img: images.includes(x.img) || IMG.test(x.img) ? x.img : images[0] })), en: { name: str(e.name, 60), colour: str(e.colour, 30), desc: str(e.desc, 500), stitch: str(e.stitch, 120), pieces: (Array.isArray(e.pieces) ? e.pieces : []).slice(0, 4).map(x => [str(x?.[0], 30), str(x?.[1], 160)]) } };
  if (!p.name) p.name = p.en.name; if (!p.en.name) p.en.name = p.name; if (!p.colour) p.colour = p.en.colour; if (!p.en.colour) p.en.colour = p.colour; if (!p.desc) p.desc = p.en.desc; if (!p.en.desc) p.en.desc = p.desc;
  return p.name && p.colour && images.length ? p : null;
}
export async function admin(req, env, ctx, url, act) {
  const post = req.method === 'POST';
  if (post && req.headers.get('origin') !== url.origin) return reply({ error: 'origin' }, 403);
  if (act === 'state') { const [a, s] = [await setting(env, 'auth'), await setting(env, 'setup')]; return reply({ ready: !!a, setup: !a && !!s, salt: a ? JSON.parse(a).salt : '' }) }
  if (act === 'setup' && post) {
    const b = await body(req), want = await setting(env, 'setup'); if (!want || await setting(env, 'auth')) return reply({ error: 'done' }, 403);
    if (await often(req, env, 'l', 10, 9e5)) return reply({ error: 'often' }, 429);
    if (!same(await sha(str(b.key, 100)), want) || !/^[0-9a-f]{32}$/.test(b.salt) || !/^[0-9a-f]{64}$/.test(b.hash)) return reply({ error: 'key' }, 403);
    await env.DB.batch([put(env, 'auth', JSON.stringify({ salt: b.salt, hash: await sha(b.hash) })), env.DB.prepare("DELETE FROM settings WHERE k='setup'")]); return enter(env);
  }
  if (act === 'login' && post) {
    const b = await body(req); if (await often(req, env, 'l', 10, 9e5)) return reply({ error: 'often' }, 429);
    const a = JSON.parse(await setting(env, 'auth') || 'null'); if (!a || !same(await sha(str(b.hash, 64)), a.hash)) return reply({ error: 'wrong' }, 403); return enter(env);
  }
  const t = token(req), ok = t && await env.DB.prepare('SELECT 1 FROM sessions WHERE hash=? AND expires>?').bind(await sha(t), Date.now()).first();
  if (!ok) return reply({ error: 'login' }, 401);
  const changed = p => { forget(); if (p && url.hostname.endsWith('.pages.dev')) ctx.waitUntil(ping(url.origin, [path(p), '/bn' + path(p), '/', '/bn', '/collection']).catch(() => {})) };
  if (act === 'all') {
    const [p, o, s, n] = await env.DB.batch([env.DB.prepare('SELECT * FROM products ORDER BY publish_at DESC,sort,id LIMIT 1500'), env.DB.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 400'), env.DB.prepare("SELECT v FROM settings WHERE k='site'"), env.DB.prepare("SELECT count(*) n FROM orders WHERE status='new'")]);
    return reply({ now: Date.now(), products: p.results.map(r => ({ ...r, data: JSON.parse(r.data) })), orders: o.results.map(r => ({ ...r, items: JSON.parse(r.items) })), set: { ...DEFAULTS, ...JSON.parse(s.results[0]?.v || '{}') }, fresh: n.results[0].n, fb: await status(env), studio: await count(env) });
  }
  if (act === 'new') return reply(await env.DB.prepare("SELECT count(*) n, max(id) last FROM orders WHERE status='new'").first());
  if (!post) return reply({ error: 'method' }, 405);
  if (act === 'panel') { // ভাটারা বাসীর কন্ট্রোল প্যানেল: লম্বা মেয়াদের চাবি আর আজকের সারাংশ
    const b = await body(req), old = await sha(t); if (b.do === 'link') { const k = random(32); await env.DB.batch([env.DB.prepare('INSERT INTO sessions(hash,expires) VALUES(?,?)').bind(await sha(k), Date.now() + 365 * 864e5), env.DB.prepare('DELETE FROM sessions WHERE hash=?').bind(old)]); return reply({ token: '__Host-lt=' + k }) }
    if (b.do === 'unlink') { await env.DB.prepare('DELETE FROM sessions WHERE hash=?').bind(old).run(); return reply({ ok: true }) }
    const d = Math.floor((Date.now() + 216e5) / 864e5) * 864e5 - 216e5, x = await env.DB.prepare("SELECT (SELECT count(*) FROM orders WHERE status='new') a,(SELECT count(*) FROM orders WHERE created_at>=?) b").bind(d).first(); return reply({ n: [['নতুন অর্ডার', x.a, 1], ['আজকের অর্ডার', x.b]] });
  }
  if (act === 'image') {
    const len = +(req.headers.get('content-length') || 0); if (!len || len > 6e6) return reply({ error: 'size' }, 413);
    const a = await req.arrayBuffer(), h = new Uint8Array(a, 0, Math.min(3, a.byteLength)); if (a.byteLength > 6e6 || h[0] !== 0xff || h[1] !== 0xd8 || h[2] !== 0xff) return reply({ error: 'type' }, 415);
    const size = url.searchParams.get('size'), of = url.searchParams.get('of'), n = /^u_[0-9a-f]{16}$/.test(of) ? of : 'u_' + random(8); await env.MEDIA.put(n + (['960', '480'].includes(size) ? '-' + size : ''), a, { metadata: { t: 'image/jpeg' } }); return reply({ ok: true, name: n });
  }
  const b = await body(req);
  if (act === 'fb-connect') { const o = await connect(env, { ...b, page: b.page || 'luxurytouchdress' }); if (o.ok) ctx.waitUntil(sync(env, true)); return reply(o, o.ok ? 200 : 400) }
  if (act === 'fb-off') { await disconnect(env); return reply({ ok: true }) }
  if (act === 'fb-toggle') { await toggle(env, b.on); return reply({ ok: true }) }
  if (act === 'fb-sync') { const o = await sync(env, true); return reply({ added: o.added || [], old: o.old?.length || 0, error: o.error || '' }) }
  if (act === 'logout') { await env.DB.prepare('DELETE FROM sessions WHERE hash=?').bind(await sha(t)).run(); return reply({ ok: true }, 200, { 'set-cookie': cookie('', 0) }) }
  if (act === 'password') {
    const a = JSON.parse(await setting(env, 'auth')); if (!same(await sha(str(b.old, 64)), a.hash)) return reply({ error: 'wrong' }, 403); if (!/^[0-9a-f]{32}$/.test(b.salt) || !/^[0-9a-f]{64}$/.test(b.hash)) return reply({ error: 'form' }, 400);
    await env.DB.batch([put(env, 'auth', JSON.stringify({ salt: b.salt, hash: await sha(b.hash) })), env.DB.prepare('DELETE FROM sessions')]); return enter(env);
  }
  if (act === 'product') {
    const p = clean(b.data || {}); if (!p) return reply({ error: 'form' }, 400); const now = Date.now(), at = num(b.publish_at, 9e12) || 0;
    if (b.id) {
      const old = await env.DB.prepare('SELECT data FROM products WHERE id=?').bind(String(b.id)).first(); if (!old) return reply({ error: 'gone' }, 404); p.code = JSON.parse(old.data).code; p.id = String(b.id); const was = JSON.parse(old.data); if (was.fb) p.fb = was.fb; if (was.fabric) p.fabric = was.fabric;
      await env.DB.prepare('UPDATE products SET data=?,hidden=?,publish_at=?,sort=?,updated_at=? WHERE id=?').bind(JSON.stringify(p), b.hidden ? 1 : 0, at, num(b.sort) ?? 500, now, p.id).run();
    } else {
      const last = num(await setting(env, 'code')) || 16, n = last + 1; p.code = 'LT-' + String(n).padStart(2, '0'); p.id = 'p' + n;
      await env.DB.batch([env.DB.prepare('INSERT INTO products(id,data,sort,hidden,publish_at,updated_at) VALUES(?,?,?,?,?,?)').bind(p.id, JSON.stringify(p), 5, b.hidden ? 1 : 0, at || now, now), put(env, 'code', String(n))]);
    }
    ctx.waitUntil(queue(env, p).catch(e => console.error(JSON.stringify({ at: 'queue', error: String(e) })))); changed(p); return reply({ ok: true, id: p.id, code: p.code });
  }
  if (act === 'product-delete') { await env.DB.batch([env.DB.prepare('DELETE FROM products WHERE id=? AND (SELECT count(*) FROM products)>1').bind(String(b.id)), env.DB.prepare('DELETE FROM photos WHERE product=?').bind(String(b.id)), env.DB.prepare('DELETE FROM hashes WHERE product=?').bind(String(b.id))]); changed(); return reply({ ok: true }) }
  if (act === 'order') { if (!['new', 'confirmed', 'sent', 'done', 'cancelled'].includes(b.status)) return reply({ error: 'form' }, 400); await env.DB.prepare('UPDATE orders SET status=?,memo=? WHERE id=?').bind(b.status, str(b.memo, 300), num(b.id, 1e9)).run(); return reply({ ok: true }) }
  if (act === 'order-delete') { await env.DB.prepare('DELETE FROM orders WHERE id=?').bind(num(b.id, 1e9)).run(); return reply({ ok: true }) }
  if (act === 'settings') {
    const phone = str(b.phone, 20).replace(/\D/g, ''); if (!/^01[3-9]\d{8}$/.test(phone)) return reply({ error: 'phone' }, 400); const wa = str(b.whatsapp, 20).replace(/\D/g, '').replace(/^0/, '880');
    const s = { phone, whatsapp: wa, messenger: str(b.messenger, 60).replace(/[^\w.]/g, '') || DEFAULTS.messenger, facebook: /^https:\/\/(www\.)?facebook\.com\//.test(b.facebook) ? str(b.facebook, 200) : DEFAULTS.facebook, pixelId: str(b.pixelId, 30).replace(/\D/g, ''), deliveryInside: num(b.deliveryInside), deliveryOutside: num(b.deliveryOutside), noticeEn: str(b.noticeEn, 160), noticeBn: str(b.noticeBn, 160), noticeUntil: num(b.noticeUntil, 9e12) || 0, rotate: !!b.rotate, todayId: str(b.todayId, 40), googleVerify: (/content="([\w-]+)"/.exec(b.googleVerify)?.[1] || str(b.googleVerify, 100)).replace(/[^\w-]/g, ''), followers: str(b.followers, 20), reviews: str(b.reviews, 20), saved: Date.now() };
    await put(env, 'site', JSON.stringify(s)).run(); changed(); return reply({ ok: true, set: s });
  }
  return reply({ error: 'unknown' }, 404);
}
export const KEY = '7c1fd0a94be24b3f8d5e6a27c390b1e4'; // IndexNow: tells Bing and others at once when a design changes
export const ping = (origin, paths) => fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ host: new URL(origin).host, key: KEY, urlList: paths.map(p => origin + p) }) });
