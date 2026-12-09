// DPP · service worker: red primero, copia local si no hay internet
const CACHE = 'dpp-v1';
const CORE = ['/dpp/', '/dpp/index.html', '/dpp/styles.css', '/dpp/data.js', '/dpp/core.js', '/dpp/app.js',
  '/dpp/assets/dpp-logo.png', '/dpp/assets/panel-rey.png', '/dpp/assets/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dpp-') && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const cacheable = (u.origin === location.origin && u.pathname.startsWith('/dpp/')) || /unpkg\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/.test(u.host);
  if (!cacheable) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('/dpp/index.html') : undefined))));
});
