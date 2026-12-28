// Watches the Facebook page and turns new product posts into designs. Runs on the server by itself.
import { newName, newVideo, remember } from './studio.js';
const API = 'https://graph.facebook.com/v26.0/';
const COL = [['লাল', 'Red', '#B3122E', 'লাল|red|scarlet'], ['গোলাপি', 'Pink', '#D9698F', 'গোলাপি|গোলাপী|পিংক|pink|rose'], ['নীল', 'Blue', '#1E4F8A', 'নীল|ব্লু|blue|navy|turquoise|teal|ফিরোজা'], ['সবুজ', 'Green', '#2F6B4A', 'সবুজ|গ্রিন|green|olive|mint|জলপাই'], ['কালো', 'Black', '#1D1B20', 'কালো|ব্ল্যাক|black'], ['অফ হোয়াইট', 'Ivory', '#E9DCBC', 'অফ[ -]?হোয়াইট|ivory|cream|off[ -]?white|ক্রিম'], ['সাদা', 'White', '#F3F1EC', 'সাদা|হোয়াইট|white'], ['বেগুনি', 'Purple', '#5B2A6E', 'বেগুনি|বেগুনী|purple|violet|lilac|lavender|পার্পল'], ['হলুদ', 'Yellow', '#D9A514', 'হলুদ|ইয়েলো|yellow|mustard'], ['কমলা', 'Orange', '#C8571B', 'কমলা|অরেঞ্জ|orange'], ['মেরুন', 'Maroon', '#5C1024', 'মেরুন|maroon|wine'], ['ধূসর', 'Grey', '#77737C', 'ধূসর|ছাই|grey|gray|ash'], ['বাদামি', 'Brown', '#6B4A32', 'বাদামি|বাদামী|brown|coffee|কফি']];
const PRODUCT = /৳|টাকা|\btaka\b|\btk\b|\bbdt\b|\bprice\b|দাম|মূল্য|প্রাইস|কামিজ|ওড়না|ওড়না|সালোয়ার|সালোয়ার|থ্রি[\s-]*পিস|থ্রিপিস|তিন[\s-]*পিস|three[\s-]*piece|3[\s-]*(pcs?|piece)|kameez|kamiz|\borna\b|dupatta|salwar|anarkali|আনারকলি|kurti|কুর্তি|\bdress\b|ড্রেস|শাড়ি|শাড়ি|\bsaree\b|unstitched|আনস্টিচ|new (collection|arrival)|নতুন কালেকশন/i;
const EN = s => s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const strip = s => s.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f\u20e3]/gu, '').replace(/#[^\s#]+/g, '').replace(/[★✦•▪◆►✓✔➤*_~]+/g, ' ').replace(/[ \t]+/g, ' ').trim();
/** Reads a post the way a shopkeeper would: is it a dress, what is it called, what colour, what price. */
export function read(message) {
  const raw = String(message || ''), t = EN(raw), n = '([1-9]\\d{0,2}(?:,\\d{3})+|[1-9]\\d{2,4})', num = m => m ? +m[1].replace(/,/g, '') : null, unit = '(?:৳|tk\\.?|taka|টাকা|bdt|/-)', word = '(?:price|প্রাইস|দাম|মূল্য|rate|মাত্র|only)';
  const old = num(new RegExp(`(?:old|regular|previous|আগের|রেগুলার|পূর্বের|before)[^\\d\\n]{0,24}${n}(?!\\d)`, 'i').exec(t)), cut = old ? t.replace(new RegExp(`(?:old|regular|previous|আগের|রেগুলার|পূর্বের|before)[^\\d\\n]{0,24}${n}`, 'i'), ' ') : t, noFee = cut.replace(/[^\n]*(?:delivery|ডেলিভারি|ডেলিভারী|charge|চার্জ|advance|অগ্রিম)[^\n]*/gi, ' ').replace(/\+?(?:88)?01[3-9][\d\s-]{8,}/g, ' ');
  const price = num(new RegExp(`${word}[^\\d\\n]{0,18}${n}(?!\\d)`, 'i').exec(noFee)) || num(new RegExp(`(?:৳|tk\\.?|bdt)\\s*${n}(?!\\d)`, 'i').exec(noFee)) || num(new RegExp(`(?<!\\d)${n}\\s*${unit}`, 'i').exec(noFee));
  let col = null, at = 1e9; for (const c of COL) { const m = new RegExp(`(?<![a-z])(?:${c[3]})`, 'i').exec(raw); if (m && m.index < at) { at = m.index; col = c } } if (/(?:multi|মাল্টি)/i.test(raw) && !col) col = null;
  const L = raw.split('\n').map(strip).filter(l => l && !/01[3-9][\d\s-]{8}/.test(EN(l)) && !/https?:|www\.|inbox|ইনবক্স|মেসেজ করুন|order now|অর্ডার করতে|whatsapp|page|পেজ/i.test(l)), body = L.filter(l => !new RegExp(`${word}|${unit}|delivery|ডেলিভারি|ডেলিভারী`, 'i').test(l));
  let name = ((body.find(l => !/^[\s\W]*(new|নতুন|latest|exclusive|special|ঈদ|eid)?[\s-]*(collection|arrivals?|কালেকশন|অফার|offer|stock)[\s\W]*$/i.test(l)) || '').split(/[,।:|]/)[0]).replace(/^[\s:.,!|।-]+|[\s:.,!|।-]+$/g, ''); if (name.length > 46 || name.length < 3) name = ''; const latin = /^[\x20-\x7e’‘–]+$/.test(name), c = col || ['মাল্টি কালার', 'Multicolour', '#8D7A56'];
  const desc = body.filter(l => l !== name).join(' ').slice(0, 480);
  return { product: PRODUCT.test(raw), price: price && price >= 200 ? price : null, oldPrice: old && price && old > price ? old : null, name: name || c[0] + ' থ্রি-পিস', nameEn: name && latin ? name : c[1] + ' three-piece', colour: c[0], colourEn: c[1], tone: c[2], desc: desc || name || c[0] + ' রঙের থ্রি-পিস।', descEn: desc && /^[\x20-\x7e\s’‘–“”]+$/.test(desc) ? desc : `A ${c[1].toLowerCase()} set from our latest collection.` };
}
async function graph(env, path, token) {
  const r = await fetch((env.FB_API || API) + path + (path.includes('?') ? '&' : '?') + 'access_token=' + encodeURIComponent(token)), j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const e = new Error(j.error?.message || 'HTTP ' + r.status); e.code = j.error?.code; throw e } return j;
}
const get = async env => JSON.parse((await env.DB.prepare("SELECT v FROM settings WHERE k='fb'").first())?.v || 'null');
const put = (env, o) => env.DB.prepare("INSERT INTO settings(k,v) VALUES('fb',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(o)).run();
const why = e => e.code === 190 ? 'token' : [10, 200, 283].includes(e.code) ? 'permission' : 'other';
/** What the admin page may know: never the key itself. */
export async function status(env) { const f = await get(env); return f ? { on: f.on, name: f.name, checked: f.checked || 0, added: f.added || 0, last: f.last || '', error: f.error || '', detail: f.detail || '', until: f.until || 0, from: f.from ?? null, old: f.old ? { done: f.old.done, posts: f.old.posts, made: f.old.made } : null } : null }
/** Swaps the short key the owner pastes for one that lasts, and keeps only the page's own key. */
const DAY = 864e5, FROM = { get '3m'() { return Date.now() - 92 * DAY }, get '1y'() { return Date.now() - 366 * DAY }, all: 0 };
export async function connect(env, b) {
  const app = String(b.app || '').trim(), secret = String(b.secret || '').trim(), key = String(b.key || '').trim(); if (!/^\d{5,25}$/.test(app) || !/^[0-9a-f]{32}$/i.test(secret) || !/^[\w-]{40,600}$/.test(key)) return { error: 'fields' };
  try {
    const long = (await graph(env, `oauth/access_token?grant_type=fb_exchange_token&client_id=${app}&client_secret=${secret}&fb_exchange_token=${encodeURIComponent(key)}`, key)).access_token, pages = (await graph(env, 'me/accounts?fields=id,name,username,access_token&limit=100', long)).data || [];
    const want = String(b.page || '').toLowerCase(), p = pages.find(x => x.id === want || x.username?.toLowerCase() === want) || (pages.length === 1 ? pages[0] : null); if (!p) return { error: 'page', pages: pages.map(x => ({ id: x.id, name: x.name })) };
    let until = 0; try { until = ((await graph(env, 'debug_token?input_token=' + encodeURIComponent(p.access_token), `${app}|${secret}`)).data?.expires_at || 0) * 1000 } catch {}
    await graph(env, p.id + '/published_posts?limit=1&fields=id', p.access_token); await put(env, { on: true, id: p.id, name: p.name, token: p.access_token, since: Date.now(), checked: 0, added: 0, until, from: FROM[b.old] ?? null }); await remember(env); return { ok: true, name: p.name };
  } catch (e) { console.error(JSON.stringify({ at: 'fb connect', error: e.message, code: e.code })); return { error: why(e), detail: String(e.message).slice(0, 200) } }
}
export const disconnect = env => env.DB.prepare("DELETE FROM settings WHERE k='fb'").run();
export async function toggle(env, on) { const f = await get(env); if (f) await put(env, { ...f, on: !!on }) }
const FIELDS = 'id,message,created_time,permalink_url,attachments{media_type,type,target{id},media{image,source},subattachments.limit(12){media_type,type,target{id},media{image,source}}}';
/** Looks for new posts every few minutes. When there are none, it walks back through the page's old posts, 25 at a time. */
export async function sync(env, force) {
  let f = await get(env); if (!f || !f.on) return { idle: true }; const now = Date.now(); if (!force && now - (f.checked || 0) < 4 * 6e4) return { idle: true };
  const claim = await env.DB.prepare("UPDATE settings SET v=json_set(v,'$.checked',?) WHERE k='fb' AND coalesce(json_extract(v,'$.checked'),0)=?").bind(now, f.checked || 0).run(); if (!claim.meta.changes) return { idle: true }; // another visit is already on it
  const out = { added: [] };
  try {
    const list = (await graph(env, `${f.id}/published_posts?limit=15&since=${Math.floor(f.since / 1000) - 60}&fields=${FIELDS}`, f.token)).data || [];
    out.added = await take(env, list, false); const old = f.old || {}; let back = {};
    if (!out.added.length && f.from != null && !old.done) {
      const r = await graph(env, `${f.id}/published_posts?limit=25&until=${Math.floor(f.since / 1000)}${old.after ? '&after=' + encodeURIComponent(old.after) : ''}&fields=${FIELDS}`, f.token), l = r.data || [], keepers = l.filter(p => +new Date(p.created_time) >= f.from);
      out.old = await take(env, keepers, true); back = { old: { after: r.paging?.cursors?.after || '', done: !l.length || !r.paging?.next || keepers.length < l.length, posts: (old.posts || 0) + l.length, made: (old.made || 0) + out.old.length } };
    }
    f = await get(env); if (f) await put(env, { ...f, ...back, checked: now, error: '', detail: '', added: (f.added || 0) + out.added.length + (out.old?.length || 0), last: out.added.at(-1)?.name || f.last || '' });
  } catch (e) { console.error(JSON.stringify({ at: 'fb sync', error: e.message, code: e.code })); f = await get(env); if (f) await put(env, { ...f, error: why(e), detail: String(e.message).slice(0, 200) }); out.error = why(e) }
  return out;
}
/** Writes posts down as designs that wait for the photo studio. Nothing is public until its photos are clear. */
async function take(env, list, old) {
  if (!list.length) return []; const now = Date.now(), known = new Set((await env.DB.prepare('SELECT id FROM fbposts WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(list.map(p => p.id))).all()).results.map(r => r.id));
  const posts = [], rows = [], photos = [];
  for (const p of list.reverse()) {
    if (known.has(p.id)) continue; const at = Math.min(+new Date(p.created_time) || now, now), r = read(p.message), rec = { id: p.id, product: '' }; posts.push(rec);
    const all = (p.attachments?.data || []).flatMap(a => a.subattachments?.data?.length ? a.subattachments.data : [a]), film = a => a.media_type === 'video' || /video/.test(a.type || '');
    const att = all.filter(a => !film(a) && a.media?.image?.src && (a.media_type === 'photo' || a.type === 'photo')).slice(0, 10), vids = all.filter(a => film(a) && a.target?.id).slice(0, 2);
    if (!att.length && !(vids.length && r.product) || (!r.product && (old ? att.length < 2 : !p.message))) continue;
    const images = att.map(a => { const name = newName(); photos.push({ name, media: String(a.target?.id || ''), src: a.media.image.src, row: rows.length, at }); return name });
    for (const a of vids) photos.push({ name: newVideo(), media: String(a.target.id), src: a.media?.source || '', row: rows.length, at }); // shown only after the studio has made it light
    rows.push({ rec, at, hidden: r.product ? 2 : 1, data: { name: r.name.slice(0, 60), colour: r.colour, tone: r.tone, price: r.price, oldPrice: r.oldPrice, inStock: true, feature: false, stitch: '', desc: r.desc, images, model: '', pieces: [], fb: p.permalink_url || '', en: { name: r.nameEn.slice(0, 60), colour: r.colourEn, desc: r.descEn, stitch: '', pieces: [] } } });
  }
  if (rows.length) { await env.DB.prepare("INSERT OR IGNORE INTO settings(k,v) VALUES('code','16')").run(); let n = +(await env.DB.prepare("UPDATE settings SET v=CAST(CAST(v AS INTEGER)+? AS TEXT) WHERE k='code' RETURNING v").bind(rows.length).first()).v - rows.length; for (const r of rows) { n++; r.id = r.rec.product = r.data.id = 'p' + n; r.data.code = 'LT-' + n } }
  if (posts.length) await env.DB.batch([env.DB.prepare("INSERT OR IGNORE INTO fbposts(id,at,product) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.product') FROM json_each(?)").bind(now, JSON.stringify(posts)),
    env.DB.prepare("INSERT INTO products(id,data,sort,hidden,publish_at,updated_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.data'),500,json_extract(value,'$.hidden'),json_extract(value,'$.at'),? FROM json_each(?)").bind(now, JSON.stringify(rows.map(({ rec, ...r }) => r))),
    env.DB.prepare("INSERT INTO photos(name,product,media,src,at) SELECT json_extract(value,'$.name'),json_extract(value,'$.product'),json_extract(value,'$.media'),json_extract(value,'$.src'),json_extract(value,'$.at') FROM json_each(?)").bind(JSON.stringify(photos.map(({ row, ...x }) => ({ ...x, product: rows[row].id }))))]);
  return rows.map(r => ({ id: r.id, code: r.data.code, name: r.data.name, hidden: r.hidden }));
}
/** Every size Facebook holds of each photo, smallest first. */
export async function media(env, ids, token) {
  const out = {}; if (!ids.length || !token) return out; const put = (id, m) => { if (m?.images?.length) out[id] = [...m.images].sort((x, y) => x.width - y.width) };
  try { const r = await graph(env, '?ids=' + ids.join(',') + '&fields=images', token); for (const id of ids) put(id, r[id]) } catch { for (const id of ids) try { put(id, await graph(env, id + '?fields=images', token)) } catch {} } return out;
}
/** A fresh address for each video. */
export async function films(env, ids, token) { const out = {}; if (token) for (const id of ids) try { out[id] = (await graph(env, id + '?fields=source', token)).source } catch {} return out }
/** Stores Facebook's own copies as they are. Used only when the studio is away. */
export async function keep(env, name, v) {
  const pick = w => v.find(i => i.width >= w) || v.at(-1), seen = new Map();
  for (const [suffix, w] of [['', 1e9], ['-960', 900], ['-480', 440]]) { const i = pick(w); let body = seen.get(i.source); if (!body) { if (!env.FB_API && !/^https:\/\/[\w.-]+\.(fbcdn\.net|cdninstagram\.com)\//.test(i.source)) throw new Error('unexpected photo address'); const r = await fetch(i.source); if (!r.ok || !/^image\/(jpeg|png|webp)/.test(r.headers.get('content-type') || '')) throw new Error('photo ' + r.status); body = await r.arrayBuffer(); if (body.byteLength > 8e6) throw new Error('photo too large'); seen.set(i.source, body) } await env.MEDIA.put(name + suffix, body, { metadata: { t: 'image/jpeg' } }) }
}
