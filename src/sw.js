const CACHE_PREFIX = `evolve:${self.registration.scope}:`;
const VERSION = CACHE_PREFIX + __CACHE_BUILD__;
const CORE = [
  './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png',
  './fonts/Vazirmatn-Regular.woff2', './fonts/Vazirmatn-Medium.woff2',
  './fonts/Vazirmatn-SemiBold.woff2', './fonts/Vazirmatn-Bold.woff2',
  ...__BUILD_FILES__,
];
const files = new Set(CORE.map((file) => new URL(file, self.registration.scope).href));
const shell = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(CORE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== VERSION).map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(caches.open(VERSION).then(async (cache) => (await cache.match(shell)) ?? fetch(request)));
  } else if (files.has(request.url)) {
    event.respondWith(caches.open(VERSION).then(async (cache) => (await cache.match(request)) ?? fetch(request)));
  }
});
