/* HabitFlow React v5 app shell. API responses are always network-only. */
const VERSION = 'habitflow-react-v5';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/metrics') return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => { if (response.ok) caches.open(VERSION).then(cache => cache.put('/index.html', response.clone())); return response; }).catch(() => caches.match('/index.html')));
    return;
  }
  event.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(request);
    try { const response = await fetch(request); if (response.ok) cache.put(request, response.clone()); return response; }
    catch { return cached || Response.error(); }
  }));
});
