// Catalogue and settings from the database, plus everything that changes by itself each day.
export const DAY = 864e5;
export const today = (now = Date.now()) => Math.floor((now + 6 * 36e5) / DAY); // Dhaka calendar day
export const DEFAULTS = {
  phone: '01600452096', whatsapp: '8801600452096', messenger: 'luxurytouchdress', facebook: 'https://www.facebook.com/luxurytouchdress',
  pixelId: '', deliveryInside: null, deliveryOutside: null, noticeEn: '', noticeBn: '', noticeUntil: 0,
  rotate: true, todayId: '', googleVerify: '', followers: '22,000', reviews: '89'
};
let memo = null; // shared by visitors: public catalogue only, never anything about a person
export const forget = () => { if (memo) memo.at = 0 };
const LIVE = 1500; // newest designs shown; older ones stay in the admin panel
export async function load(env) {
  if (memo && Date.now() - memo.at < 20000) return memo;
  try {
    const rev = (await env.DB.prepare("SELECT v FROM settings WHERE k='rev'").first())?.v || '0'; if (memo && memo.rev === rev) { memo.at = Date.now(); return memo } // nothing changed: skip reading the catalogue
    const [a, b] = await env.DB.batch([env.DB.prepare('SELECT * FROM products WHERE hidden=0 ORDER BY publish_at DESC,sort,id LIMIT ' + LIVE), env.DB.prepare("SELECT v FROM settings WHERE k='site'")]);
    let rows = a.results.map(r => ({ ...r, data: JSON.parse(r.data) }));
    if (!rows.length) { // first visit after set-up: fill the catalogue
      rows = await (await env.ASSETS.fetch('https://x/seed.json')).json();
      await env.DB.batch(rows.map(r => env.DB.prepare('INSERT OR IGNORE INTO products(id,data,sort,hidden,publish_at,updated_at) VALUES(?,?,?,0,?,?)').bind(r.id, JSON.stringify(r.data), r.sort, r.publish_at, r.updated_at)));
    }
    return memo = { at: Date.now(), rev, rows, set: { ...DEFAULTS, ...(b.results[0] ? JSON.parse(b.results[0].v) : {}) } };
  } catch (e) {
    console.error(JSON.stringify({ at: 'load', error: String(e) }));
    if (memo) return memo;
    return { at: 0, rows: await (await env.ASSETS.fetch('https://x/seed.json')).json(), set: { ...DEFAULTS } };
  }
}
export const modelPic = d => d.model && d.images.includes(d.model) ? d.model : d.images.find(n => n.startsWith('m_')) || '';
/** What the public sees today, in today's order. Worked out once a minute. */
export function shelf(cat, now = Date.now()) { return cat.shelf && now - cat.shelf.made < 6e4 ? cat.shelf : cat.shelf = { made: now, ...arrange(cat, now) } }
function arrange({ rows, set }, now) {
  const day = today(now), live = rows.filter(r => !r.hidden && r.publish_at <= now);
  const all = live.map(r => ({ ...r.data, id: r.id, at: r.publish_at, updated: Math.max(r.updated_at, r.publish_at), fresh: r.publish_at > now - 14 * DAY }));
  const fresh = all.filter(p => p.fresh).sort((a, b) => b.at - a.at); let rest = all.filter(p => !p.fresh);
  rest.sort((a, b) => b.at - a.at); if (set.rotate && rest.length) { const top = rest.slice(0, 24), k = day * 3 % top.length; rest = [...top.slice(k), ...top.slice(0, k), ...rest.slice(24)] }
  const list = [...fresh, ...rest], worn = all.filter(p => p.inStock && modelPic(p)), models = worn.length ? worn : list.filter(p => p.inStock).slice(0, 6);
  const start = models.length ? day % models.length : 0, looks = [...models.slice(start), ...models.slice(0, start)];
  const pin = looks.findIndex(p => p.id === set.todayId); if (pin > 0) looks.unshift(...looks.splice(pin, 1));
  // Studio photos open the page: the cut-out first, the rest take turns
  const star = models.filter(p => p.feature), s0 = star.length ? day % star.length : 0, hero = [...star.slice(s0), ...star.slice(0, s0)].sort((a, b) => (b.id === 'l') - (a.id === 'l'));
  return { day, list, looks, hero: hero.length ? hero : looks, version: day.toString(36) + rows.reduce((m, r) => Math.max(m, r.updated_at), set.saved || 0).toString(36) + list.length };
}
export const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const path = p => '/design/' + p.code.toLowerCase() + (slugify(p.en?.name || '') ? '-' + slugify(p.en.name) : '');
