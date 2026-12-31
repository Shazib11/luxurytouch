import BN from './i18n.js';
import { load, shelf, path, DAY, today } from './data.js';
import * as pg from './pages.js';
import { order, admin, reply, ping, KEY } from './api.js';
import { FRAME, panelIn, panelOut } from './panel.js';
import { sync } from './fb.js';
import { isStudio, next, done, rescue, count, photo, video, HD } from './studio.js';
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' };
const send = (b, type, cache = 'public, max-age=60', status = 200) => new Response(b, { status, headers: { 'content-type': type + '; charset=utf-8', 'cache-control': cache, ...SAFE } });
const html = (b, status = 200) => send(b, 'text/html', 'public, max-age=0, must-revalidate', status);
const go = (u, s = 301) => new Response(null, { status: s, headers: { location: u } });
const js = o => JSON.stringify(o).replace(/</g, '\\u003c');
const CERT = '70:CB:83:28:2E:C5:D3:C1:D7:9B:16:66:AE:1C:1B:F7:BC:AF:8F:32:0C:3A:95:E6:57:CC:D9:64:D0:E2:B3:B3';

async function serve(req, env, ctx) {
  const url = new URL(req.url); let p = url.pathname;
  if (p.startsWith('/api/admin/')) return panelOut(req, await admin(panelIn(req), env, ctx, url, p.slice(11)));
  if (p === '/api/order') return req.method === 'POST' ? order(req, env) : reply({ error: 'method' }, 405);
  if (p.startsWith('/api/studio/')) {
    if (req.method !== 'POST') return reply({ error: 'method' }, 405); if (!await isStudio(req, env, env.GH_AUD || url.origin)) return reply({ error: 'pass' }, 401);
    if (p === '/api/studio/next') { await sync(env); return reply(await next(env, url.origin)) }
    if (p === '/api/studio/done') { const t = await req.text(); if (t.length > 9000) return reply({ error: 'body' }, 413); const o = await done(env, JSON.parse(t).items); if (o.live.length && url.hostname.endsWith('.pages.dev')) ctx.waitUntil(ping(url.origin, [...o.live.flatMap(d => [path(d), '/bn' + path(d)]), '/', '/collection']).catch(() => {})); return reply({ ok: true, live: o.live.length }) }
    return reply({ error: 'unknown' }, 404);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return reply({ error: 'method' }, 405);
  if (p === '/admin' || p === '/admin/') { const r = await env.ASSETS.fetch(new URL('/admin-app', url)), { 'x-frame-options': _, ...safe } = SAFE; return new Response(r.body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...safe, 'content-security-policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; " + FRAME + "; base-uri 'none'; form-action 'self'" } }) }
  if (p.startsWith('/admin-app')) return go('/admin');
  let m = /^\/media\/(u_[0-9a-f]{16})(-960|-480)?\.jpg$/.exec(p);
  if (p === '/api/waiting') { await sync(env); const n = await count(env); return reply({ waiting: n.wait }) }
  if (p === '/api/tick') { ctx.waitUntil(sync(env).then(() => rescue(env)).catch(e => console.error(JSON.stringify({ at: 'tick', error: String(e) })))); return reply({ ok: true }) }
  { const v = /^\/media\/(v_ff[0-9a-f]{14})\.mp4$/.exec(p); if (v) return video(env, req, v[1]) }
  if (m && HD.test(m[1])) return photo(env, ctx, req, m[1], m[2] || '');
  if (m) { const s = await env.MEDIA.get(m[1] + (m[2] || ''), { type: 'stream', cacheTtl: 86400 }) || (m[2] && await env.MEDIA.get(m[1], { type: 'stream', cacheTtl: 86400 })); return s ? new Response(s, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', ...SAFE } }) : send('', 'text/plain', 'no-store', 404) }
  if (p === '/bn.js') return send('window.LT_BN=' + js(BN), 'text/javascript', 'public, max-age=31536000, immutable');
  if (p === `/${KEY}.txt`) return send(KEY, 'text/plain');
  if (p === '/.well-known/assetlinks.json') return send(js([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'bd.luxurytouch.app', sha256_cert_fingerprints: [CERT] } }]), 'application/json');
  if (p === '/robots.txt') return send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${url.origin}/sitemap.xml\n`, 'text/plain');

  // Old addresses
  if (p === '/index.html') return go('/'); if (p === '/offer.html') return go('/offer' + url.search); if (p === '/privacy.html') return go('/privacy');
  if (p === '/' && url.searchParams.get('lang') === 'bn') return go('/bn');
  if (p.length > 1 && p.endsWith('/')) return go(p.replace(/\/+$/, '') + url.search || '/');

  const cat = await load(env), sh = shelf(cat); if (!/\.(js|xml)$/.test(p)) ctx.waitUntil(sync(env).catch(() => {}));
  if (p === '/products.js') return send('window.LT_PRODUCTS = ' + js(sh.list.slice(0, Math.min(+url.searchParams.get('n') || 120, 800)).map(({ at, updated, fresh, fb, twin, ...x }) => x)) + ';', 'text/javascript');
  if (p === '/config.js') { const s = cat.set; return send(`window.LT_CONFIG = {\n  phone: '${s.phone}',\n  whatsapp: '${s.whatsapp}',\n  deliveryInside: ${s.deliveryInside},\n  deliveryOutside: ${s.deliveryOutside},\n  looks: '${[...new Set([...sh.hero, ...sh.looks].map(x => x.id))].join(',')}',\n  today: '${sh.looks[0]?.id || ''}'\n};`, 'text/javascript') }
  let lang = 'en';
  if (p === '/bn' || p.startsWith('/bn/')) { lang = 'bn'; p = p.slice(3) || '/' } else if ((p === '/offer' || p === '/data.js') && url.searchParams.get('lang') === 'bn') lang = 'bn';
  const c = pg.speak(lang, cat, sh, url.origin);
  if (p === '/data.js') return send('window.LT_ITEMS=' + js(pg.slim(c)), 'text/javascript', url.searchParams.get('v') === sh.version ? 'public, max-age=86400' : 'no-store');
  if (p === '/sitemap.xml') return send(sitemap(url.origin, sh, c), 'application/xml', 'public, max-age=3600');
  if (p === '/') return html(pg.home(c));
  if (p === '/collection') return html(pg.collection(c, '', +url.searchParams.get('page') || 1));
  if ((m = /^\/colour\/([a-z0-9-]+)$/.exec(p))) { const h = pg.collection(c, m[1], +url.searchParams.get('page') || 1); if (h) return html(h) }
  if ((m = /^\/design\/(lt-\d+)(-.*)?$/i.exec(p))) { const x = sh.list.find(x => x.code.toLowerCase() === m[1].toLowerCase()); if (x) return path(x) === p ? html(pg.product(c, c.P.find(y => y.id === x.id))) : go(c.L(path(x))) }
  if (p === '/bag') return html(pg.bag(c));
  if (p === '/privacy') return html(pg.privacy(c));
  if (p === '/offer') { const k = (url.searchParams.get('p') || '').toLowerCase(), x = c.P.find(x => x.code.toLowerCase() === k) || c.looks[0] || c.P[0]; return html(pg.offer(c, x)) }
  if (lang === 'en') { const r = await env.ASSETS.fetch(req); if (r.status !== 404) return r }
  return html(pg.missing(c), 404);
}
function sitemap(o, sh, c) {
  const d = t => new Date(t).toISOString().slice(0, 10), day = d(today() * DAY), x = pg.esc;
  const row = (p, mod, imgs = []) => ['', '/bn'].map(b => `<url><loc>${o}${b + (p === '/' && b ? '' : p)}</loc><lastmod>${mod}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${o}${p}"/><xhtml:link rel="alternate" hreflang="bn" href="${o}/bn${p === '/' ? '' : p}"/>${imgs.map(n => `<image:image><image:loc>${o}${pg.pic(n)}</image:loc></image:image>`).join('')}</url>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${row('/', day)}${row('/collection', day)}${[...pg.colours(c).keys()].map(k => row('/colour/' + k, day)).join('')}${sh.list.map(p => row(x(path(p)), d(p.updated), p.images)).join('')}${row('/privacy', '2026-12-27')}</urlset>`;
}
export default {
  async fetch(req, env, ctx) {
    try { return await serve(req, env, ctx) } catch (e) {
      if (typeof e === 'number') return reply({ error: 'body' }, e);
      console.error(JSON.stringify({ at: new URL(req.url).pathname, error: String(e?.stack || e) }));
      return new URL(req.url).pathname.startsWith('/api/') ? reply({ error: 'server' }, 500) : send('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Luxury Touch</title><body style="font:18px/1.6 sans-serif;padding:12vh 8vw;background:#17161A;color:#F3EEE4"><h1>Please try again in a minute</h1><p><a style="color:#E9DCBC" href="https://m.me/luxurytouchdress">Message us on Facebook</a>', 'text/html', 'no-store', 500);
    }
  }
};
