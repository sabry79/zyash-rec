// Keeps the app opening without internet. Its own files are refreshed from the network whenever it is there.
const CACHE = 'recora-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'i18n.js', 'pwa.js', 'board.js', 'ai.js', 'bg.js', 'links.js', 'share.js', 'config.js', 'adhkar.js', 'ticker.js',
  'prompter.html', 'prompter.js', 'manifest.webmanifest', 'brand/logo.svg', 'brand/dot.svg', 'brand/icon-192.png', 'brand/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !fonts)) return;
  const keep = (res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  // Large engines and fonts rarely change: cached copy first. Everything else: network first.
  if (fonts || url.pathname.includes('/vendor/')) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
