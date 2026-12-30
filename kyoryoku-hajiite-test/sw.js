/* なぞって君（Web版）：電波がなくても開くための保存係（ポータルの sw.js と同じ考え方。2026-12-11）
   ・画面（index.html・app.js など）：端末の控えをすぐ出し、裏で新しい版を受け取る。版番号（APP_VER）が変わっていたら画面に知らせる
   ・部品（lib の pdf.js・SheetJS、Firebase）：一度受け取ったら端末のものを使う
   置き場（/nazotte/ か 試し用の /nazotte-test/）から控えの名前を決めるので、試し用と本番の控えは混ざらない */
const BASE = new URL('./', self.location.href).pathname;            // /nazotte/ など
const P = BASE.split('/').filter(Boolean)[0] || 'nazotte';          // nazotte（試し用は nazotte-test）
const SHELL = P + '-shell-v1', LIB = P + '-lib-v1';
const SHELL_FILES = ['./', 'app.css', 'app.js', 'dwg.js', 'zumen.js', 'shashin_calc.js', 'shashin.js', 'sen.js', 'calc.js', 'login.js', 'manifest.json', 'icon.png', 'kyotsu.css', 'kyotsu_icon.css', 'ui.css', 'shukei.js', 'ui.js', 'tanmatsu.js', 'tanka.js', 'ate.js', 'hyo.js', 'yobina.js', 'mitsu.js', 'yosan.js', 'kiki.js', 'torikomi.js', 'karaxl.js', 'kaixl.js', 'gamen.js', 'settei.js', 'shoshiki.js', 'sho.js', 'kagi.js', 'yosan_gamen.js', 'kyaku.js', 'kikikake.js', 'juryo_calc.js', 'betsuan.js', 'omosa.js', 'tanka_gamen.js', 'shitei.js', 'hajiite.css', 'hajiite512.png', 'hajiite192.png', 'hajiite180.png'];
const LIB_FILES = ['lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/xlsx.full.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([
    caches.open(SHELL).then(c => Promise.all(SHELL_FILES.map(u =>
      fetch(u + '?sw=' + Date.now(), { cache: 'no-store' }).then(r => { if (r.ok) return c.put(u, r); }).catch(() => { })))),
    caches.open(LIB).then(c => Promise.all(LIB_FILES.map(u =>
      c.match(u).then(hit => hit || fetch(u).then(r => { if (r.ok) return c.put(u, r); })).catch(() => { }))))
  ]).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(P + '-') && ![SHELL, LIB].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const ver = t => ((t || '').match(/APP_VER = '([^']+)'/) || [])[1] || '';
async function shell(req, ev) {
  const c = await caches.open(SHELL);
  const path = new URL(req.url).pathname, page = path === BASE || path === BASE + 'index.html';
  const key = page ? './' : path;
  const hit = await c.match(key, { ignoreSearch: true });
  const hitCopy = hit && page ? hit.clone() : null;   // 版番号を比べる分を先に写す（ポータル 2026-11-05 と同じ）
  // 配信元（GitHub）の中継が古い版を返すことがあるので、毎回ちがう印（?sw=）を付けて最新を受け取る
  const fresh = new URL(page ? BASE : req.url, self.location.href); fresh.searchParams.set('sw', Date.now());
  const net = fetch(fresh.href, { cache: 'no-store' }).then(async r => {
    if (r.ok) {
      const old = hitCopy ? ver(await hitCopy.text()) : '', now = page ? ver(await r.clone().text()) : '';
      await c.put(key, r.clone());
      if (hit && old && now && old !== now && req.mode === 'navigate') {
        (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage({ type: 'nazotte-update' }));
      }
    }
    return r;
  });
  if (hit) { ev.waitUntil(net.catch(() => { })); return hit; }
  return net;
}
async function cacheFirst(name, req, key) {
  const c = await caches.open(name);
  const hit = await c.match(key || req, { ignoreSearch: !!key });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') await c.put(key || req, r.clone());
  return r;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.searchParams.has('check') || !u.pathname.startsWith(BASE) || u.pathname.endsWith('/sw.js')) return;
    if (u.pathname.startsWith(BASE + 'lib/')) { e.respondWith(cacheFirst(LIB, req, u.pathname.slice(BASE.length))); return; }
    e.respondWith(shell(req, e));
    return;
  }
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) { e.respondWith(cacheFirst(LIB, req)); return; }
});
