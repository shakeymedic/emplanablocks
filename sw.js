// sw.js - Regional Anaesthesia Guide offline support. Bump SW_VERSION on every release.
// Only the app's own files are cached. The app never sends or stores patient details.
const SW_VERSION = 'ra-v2.2.0';
const STATIC_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './theme-init.js',
    './sw-register.js',
    './js/app.js',
    './js/blocks.js',
    './js/checklists.js',
    './js/dose.js',
    './js/note.js',
    './js/identifiers.js',
    './js/sonoanatomy.js',
    './js/learnmedia.js',
    './js/bodymap.js',
    './js/icons.js',
    './fonts/inter-latin-wght-normal.woff2',
    './manifest.webmanifest',
    './privacy.html',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/maskable-512.png',
    './icons/apple-touch-icon.png',
    './img/learn/sap-scan.webp',
    './img/learn/sap-probe.webp',
    './img/learn/esp-scan.webp',
    './img/learn/esp-probe.webp',
    './img/learn/axillary-scan.webp',
    './img/learn/axillary-probe.webp',
    './img/learn/fib-scan.webp',
    './img/learn/fib-probe.webp',
    './img/learn/femoral-scan.webp',
    './img/learn/femoral-probe.webp',
    './img/learn/popliteal-scan.webp',
    './img/learn/popliteal-probe.webp'
];
const LOGO = 'https://raw.githubusercontent.com/shakeymedic/wmem/main/emevidence_logo.png';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SW_VERSION)
            .then((cache) => cache.addAll(STATIC_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== SW_VERSION).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Network first (so updates arrive), falling back to the cache when offline, slow or on a server error (5xx).
// Other responses, such as a 404 for a page taken down on purpose, are passed through.
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    if (!sameOrigin && req.url !== LOGO) return;

    event.respondWith((async () => {
        const cache = await caches.open(SW_VERSION);
        try {
            const res = await Promise.race([
                fetch(req),
                new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000))
            ]);
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            if (res && res.status >= 500) {
                const cached = await cache.match(req, { ignoreSearch: sameOrigin });
                if (cached) return cached;
            }
            return res;
        } catch (e) {
            const cached = await cache.match(req, { ignoreSearch: sameOrigin });
            if (cached) return cached;
            if (req.mode === 'navigate') return cache.match('./index.html');
            throw e;
        }
    })());
});
