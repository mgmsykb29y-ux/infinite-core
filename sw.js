/* オフライン対応。ファイルを更新したら CACHE の番号を上げる */
const CACHE = 'mukyu-core-4.4.0';
const FILES = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/data2.js', 'js/data3.js', 'js/stage2.js', 'js/stage3.js', 'js/stage4.js', 'js/stage5.js', 'js/stage6.js', 'js/stage7.js', 'js/stage8.js', 'js/stage9.js', 'js/ui8.js', 'js/ui9.js', 'js/ui7.js', 'js/ui6.js', 'js/art5.js', 'js/ui5.js', 'js/data4.js', 'js/art3.js', 'js/art4.js', 'js/art2.js', 'js/tutorial.js', 'js/core.js', 'js/art.js', 'js/fx.js', 'js/ui.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mukyu-core-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET') return; e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))); });
