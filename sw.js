const CACHE = 'pomodoro-v3', FILES = ['./', 'index.html', 'styles.css', 'theme.js', 'fonts/figtree-latin-wght-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', 'timer.js', 'app.js', 'manifest.json', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
