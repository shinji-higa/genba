/* 気流の見える化：電波がなくても開くための控え。つながるときはいつも新しい物を使い、つながらないときだけ控えを出す */
const C = 'kiryu-v1', BASE = new URL('./', self.location.href).pathname, FB = 'https://www.gstatic.com/firebasejs/';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const key = r => { const u = new URL(r.url); return u.origin + u.pathname.replace(/index\.html$/, ''); };
async function net(req) {
  const c = await caches.open(C), k = key(req), hit = await c.match(k);
  if (hit && req.url.startsWith(FB)) return hit;   // 版の番号が URL に入っているので、替わらない
  const go = fetch(req.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(k, r.clone()); return r; });
  if (!hit) return go;
  go.catch(() => { });
  return Promise.race([go.then(r => r.ok ? r : hit, () => hit), new Promise(r => setTimeout(() => r(hit), 6000))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.searchParams.has('check')) return;
  if (u.origin === location.origin ? u.pathname.startsWith(BASE) && !u.pathname.endsWith('/sw.js') : u.href.startsWith(FB)) e.respondWith(net(e.request));
});
