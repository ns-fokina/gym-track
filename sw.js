// Offline cache. Bump VERSION when app files change.
const VERSION = 'gt-v26';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'data/bodymap.js', 'data/seed.js', 'manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'gt-img').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin && u.pathname.includes('/img/')) {
    // pictures: show the saved copy at once, refresh it in the background; keep only good answers
    e.respondWith(caches.open('gt-img').then(async c => {
      const key = u.origin + u.pathname, hit = await c.match(key);
      const net = fetch(key, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
  } else if (u.origin === location.origin) {
    // network first for app files so updates arrive, cache as fallback offline
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
  } else if (u.hostname === 'cdn.jsdelivr.net') {
    // exercise images: cache first
    e.respondWith(caches.open('gt-img').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; })));
  }
});
