// The photo studio. A free GitHub job (studio/studio.py) asks for photos, makes them clear, stores them, and reports back here.
// It proves who it is with GitHub's own signed pass, so there is no password anywhere.
import { forget } from './data.js';
import { media, films, keep } from './fb.js';
const REPO = 'Shazib11/luxurytouch', FLOW = REPO + '/.github/workflows/photo-studio.yml@refs/heads/main', ISS = 'https://token.actions.githubusercontent.com';
export const VID = /^v_ff[0-9a-f]{14}$/, ITEM = /^[uv]_ff[0-9a-f]{14}$/, still = (v, i) => 'u_ff' + v.slice(4, 17) + i;
export const newVideo = () => 'v' + newName().slice(1);
export const HD = /^u_ff[0-9a-f]{14}$/;
export const newName = () => 'u_ff' + [...crypto.getRandomValues(new Uint8Array(7))].map(x => x.toString(16).padStart(2, '0')).join('');
let keys = null;
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), part = s => JSON.parse(new TextDecoder().decode(b64(s)));
export async function isStudio(req, env, origin) {
  try {
    const t = /^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get('authorization') || ''); if (!t) return false;
    const h = part(t[1]), p = part(t[2]), iss = env.GH_ISS || ISS, now = Date.now() / 1000;
    if (h.alg !== 'RS256' || p.iss !== iss || p.aud !== origin || p.exp < now || p.nbf > now + 60 || p.repository !== REPO || p.ref !== 'refs/heads/main' || p.job_workflow_ref !== FLOW) return false;
    if (!keys || keys.at < Date.now() - 36e5 || !keys.k.some(k => k.kid === h.kid)) keys = { at: Date.now(), k: (await (await fetch(iss + '/.well-known/jwks')).json()).keys };
    const j = keys.k.find(k => k.kid === h.kid); if (!j) return false;
    const key = await crypto.subtle.importKey('jwk', { kty: j.kty, n: j.n, e: j.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(t[3]), new TextEncoder().encode(t[1] + '.' + t[2]));
  } catch (e) { console.error(JSON.stringify({ at: 'studio pass', error: String(e) })); return false }
}
const seen = env => env.DB.prepare("INSERT INTO settings(k,v) VALUES('studio',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(Date.now()));
/** Five photos at a time, newest designs first. A photo that was handed out and never came back is offered again. */
export async function next(env, origin) {
  const now = Date.now(), [, q, f] = await env.DB.batch([seen(env), env.DB.prepare('SELECT name,media,src FROM photos WHERE state=0 OR (state=1 AND taken<?) ORDER BY state, at DESC LIMIT 5').bind(now - 54e5), env.DB.prepare("SELECT v FROM settings WHERE k='fb'")]), l = q.results; if (!l.length) return { photos: [] };
  await env.DB.prepare('UPDATE photos SET state=CASE WHEN tries>=4 THEN 3 ELSE 1 END, taken=?, tries=tries+1 WHERE name IN (SELECT value FROM json_each(?))').bind(now, JSON.stringify(l.map(x => x.name))).run();
  const token = JSON.parse(f.results[0]?.v || 'null')?.token, best = await media(env, l.filter(x => HD.test(x.name)).map(x => x.media).filter(Boolean), token), film = await films(env, l.filter(x => VID.test(x.name)).map(x => x.media).filter(Boolean), token);
  return { photos: l.map(x => VID.test(x.name) ? { name: x.name, kind: 'video', stills: [0, 1, 2].map(i => still(x.name, i)), url: x.src.startsWith('/') ? origin + x.src : film[x.media] || x.src } : ({ name: x.name, url: x.src.startsWith('/') ? origin + x.src : best[x.media]?.at(-1)?.source || x.src })) };
}
const bands = h => /^[0-9a-f]{16}$/.test(h) ? [0, 1, 2, 3].map(i => i + h.slice(i * 4, i * 4 + 4)) : [];
const far = (a, b) => { let n = 0; for (let i = 0; i < 16; i += 8) { let x = (parseInt(a.slice(i, i + 8), 16) ^ parseInt(b.slice(i, i + 8), 16)) >>> 0; while (x) { n += x & 1; x >>>= 1 } } return n };
/** The first designs were made by hand. Their photo prints are kept too, so the page's old posts of them are not added twice. */
export async function remember(env) { const l = await (await env.ASSETS.fetch('https://x/hashes.json')).json(); await env.DB.prepare("INSERT OR IGNORE INTO hashes(band,product,hash) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]') FROM json_each(?)").bind(JSON.stringify(l.flatMap(([p, h]) => bands(h).map(b => [b, p, h])))).run() }
export async function done(env, items) {
  items = (Array.isArray(items) ? items : []).slice(0, 12).filter(x => ITEM.test(x?.name)).map(x => ({ name: x.name, s: x.ok ? 2 : 3, hash: x.ok && VID.test(x.name) ? 's' + Math.min(3, x.stills | 0) : x.ok && /^[0-9a-f]{16}$/.test(x.hash) ? x.hash : '' })); if (!items.length) return { live: [] };
  const j = JSON.stringify(items), r = await env.DB.batch([seen(env), env.DB.prepare("UPDATE photos SET state=json_extract(j.value,'$.s'), hash=json_extract(j.value,'$.hash') FROM json_each(?) j WHERE photos.name=json_extract(j.value,'$.name') AND photos.state<2").bind(j), env.DB.prepare('SELECT DISTINCT product FROM photos WHERE name IN (SELECT value FROM json_each(?))').bind(JSON.stringify(items.map(x => x.name)))]);
  const live = []; for (const { product } of r[2].results) { const d = await finish(env, product); if (d) live.push(d) } if (live.length) forget(); return { live };
}
/** When every photo of a design has come back: drop the bad ones, spot repeats, then open it to the public. */
async function finish(env, id) {
  const [a, b] = await env.DB.batch([env.DB.prepare('SELECT * FROM products WHERE id=?').bind(id), env.DB.prepare('SELECT name,src,state,hash FROM photos WHERE product=?').bind(id)]), row = a.results[0], ph = b.results; if (!row || ph.some(x => x.state < 2)) return null;
  const was = row.data; let text = was; for (const x of ph) { const old = /^\/media\/(u_[0-9a-f]{16})\.jpg$/.exec(x.src)?.[1]; if (old && x.state === 2) text = text.replaceAll(`"${old}"`, `"${x.name}"`) }
  const d = JSON.parse(text), bad = new Set(ph.filter(x => x.state === 3).map(x => x.name)), clips = ph.filter(x => VID.test(x.name) && x.state === 2);
  if (clips.length) { d.videos = clips.map(x => x.name); if (!d.images.length) d.images = clips.flatMap(x => Array.from({ length: +x.hash.slice(1) || 0 }, (_, i) => still(x.name, i))) }
  { const good = d.images.filter(n => !bad.has(n)); if (good.length || row.hidden === 2) d.images = good } let hidden = row.hidden, twin = null;
  if (hidden === 2) {
    hidden = d.images.length ? 0 : 1; if (!d.images.length) return void await env.DB.prepare('UPDATE products SET hidden=1,updated_at=? WHERE id=?').bind(Date.now(), id).run();
    const mine = ph.filter(x => x.hash.length === 16), bs = mine.flatMap(x => bands(x.hash)), near = (await env.DB.prepare('SELECT product,hash FROM hashes WHERE band IN (SELECT value FROM json_each(?)) AND product<>? LIMIT 400').bind(JSON.stringify(bs), id).all()).results;
    const hits = new Map(); for (const x of mine) for (const p of new Set(near.filter(n => far(n.hash, x.hash) <= 3).map(n => n.product))) hits.set(p, (hits.get(p) || 0) + 1);
    const best = [...hits].sort((x, y) => y[1] - x[1])[0]; if (best && mine.length && best[1] * 2 >= mine.length) twin = await env.DB.prepare('SELECT id,hidden,publish_at,data FROM products WHERE id=?').bind(best[0]).first();
    if (twin && !twin.hidden) { if (/^p\d+$/.test(twin.id) && twin.publish_at < row.publish_at && !JSON.parse(twin.data).price === !d.price) await env.DB.prepare('UPDATE products SET hidden=1,updated_at=? WHERE id=?').bind(Date.now(), twin.id).run(); else { hidden = 1; d.twin = JSON.parse(twin.data).code } }
  }
  const all = JSON.stringify(ph.filter(x => x.hash.length === 16).flatMap(x => bands(x.hash).map(b => [b, x.hash]))), out = JSON.stringify(d);
  const q = [env.DB.prepare("INSERT OR IGNORE INTO hashes(band,product,hash) SELECT json_extract(value,'$[0]'),?,json_extract(value,'$[1]') FROM json_each(?)").bind(id, all)];
  if (out !== was || hidden !== row.hidden) q.push(env.DB.prepare('UPDATE products SET data=?,hidden=?,updated_at=? WHERE id=? AND updated_at=?').bind(out, hidden, Date.now(), id, row.updated_at));
  await env.DB.batch(q); return hidden === 0 && (out !== was || row.hidden) ? d : null;
}
/** Photos added by hand in the admin panel go through the studio too. The design is live at once and the photo is swapped later. */
export async function queue(env, p) {
  const l = p.images.filter(n => !HD.test(n) && /^u_/.test(n)); if (!l.length) return;
  await env.DB.prepare("INSERT INTO photos(name,product,src,at) SELECT json_extract(value,'$.n'),?,json_extract(value,'$.s'),? FROM json_each(?) WHERE NOT EXISTS (SELECT 1 FROM photos WHERE src=json_extract(value,'$.s') AND product=?)").bind(p.id, Date.now(), JSON.stringify(l.map(n => ({ n: newName(), s: `/media/${n}.jpg` }))), p.id).run();
}
/** If the studio has been silent for hours, a new post must not wait for ever: publish it with Facebook's own photos. */
export async function rescue(env) {
  const now = Date.now(), late = now - 3 * 36e5, s = await env.DB.prepare("SELECT v FROM settings WHERE k='studio'").first(); if (+(s?.v || 0) > late) return;
  const r = await env.DB.prepare("SELECT id FROM products WHERE hidden=2 AND json_array_length(data,'$.images')>0 AND updated_at<? AND publish_at>? LIMIT 1").bind(late, now - 2 * 864e5).first(); if (!r) return;
  const f = JSON.parse((await env.DB.prepare("SELECT v FROM settings WHERE k='fb'").first())?.v || 'null'), l = (await env.DB.prepare('SELECT name,media,src FROM photos WHERE product=? AND state<2 AND substr(name,1,1)=?').bind(r.id, 'u').all()).results, best = await media(env, l.map(x => x.media).filter(Boolean), f?.token);
  for (const x of l) await keep(env, x.name, best[x.media]?.length ? best[x.media] : [{ width: 720, source: x.src }]); await env.DB.prepare('UPDATE products SET hidden=0,updated_at=? WHERE id=? AND hidden=2').bind(now, r.id).run(); forget();
}
export async function count(env) { const [a, s] = await env.DB.batch([env.DB.prepare('SELECT state,count(*) n FROM photos GROUP BY state'), env.DB.prepare("SELECT v FROM settings WHERE k='studio'")]), n = Object.fromEntries(a.results.map(x => [x.state, x.n])); return { wait: (n[0] || 0) + (n[1] || 0), done: n[2] || 0, bad: n[3] || 0, seen: +(s.results[0]?.v || 0) } }
/** Finished photos live in the GitHub project: small ones on its web pages, large ones in the "photos" branch. */
export async function photo(env, ctx, req, name, size) {
  const c = globalThis.caches?.default, hit = await c?.match(req.url); if (hit) return hit;
  const dir = name.slice(4, 6), web = env.PHOTO_WEB || 'https://shazib11.github.io/luxurytouch/p/', raw = env.PHOTO_RAW || 'https://raw.githubusercontent.com/' + REPO + '/';
  const from = size ? [`${web}${dir}/${name}${size}.webp`, `${raw}gh-pages/p/${dir}/${name}${size}.webp`] : [`${raw}photos/${dir}/${name}.jpg`];
  for (const u of from) { const r = await fetch(u, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 2592000, '300-599': 0 } } }).catch(() => null); if (r?.status === 200) { const o = new Response(r.body, { headers: { 'content-type': size ? 'image/webp' : 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }); if (c) ctx.waitUntil(c.put(req.url, o.clone()).catch(() => {})); return o } }
  const s = await env.MEDIA.get(name + size, 'stream') || (size && await env.MEDIA.get(name, 'stream')); return s ? new Response(s, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=900' } }) : new Response('', { status: 404, headers: { 'cache-control': 'no-store' } });
}
/** Videos, passed on piece by piece so phones can start and skip. */
export async function video(env, req, name) {
  const dir = name.slice(4, 6), web = env.VIDEO_WEB || 'https://shazib11.github.io/luxurytouch/v/', raw = env.PHOTO_RAW || 'https://raw.githubusercontent.com/' + REPO + '/', range = req.headers.get('range');
  for (const u of [`${web}${dir}/${name}.mp4`, `${raw}gh-pages/v/${dir}/${name}.mp4`]) {
    const r = await fetch(u, { headers: range && /^bytes=[\d-]+$/.test(range) ? { range } : {}, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 2592000, '300-599': 0 } } }).catch(() => null);
    if (r?.status === 200 || r?.status === 206) { const h = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' }; for (const k of ['content-length', 'content-range']) if (r.headers.get(k)) h[k] = r.headers.get(k); return new Response(r.body, { status: r.status, headers: h }) }
  }
  return new Response('', { status: 404, headers: { 'cache-control': 'no-store' } });
}
