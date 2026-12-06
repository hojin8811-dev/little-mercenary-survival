/* ============================================================
   《꼬마용병생존기》 v10 — Service Worker (가로 전용)
   Network-First: 항상 네트워크를 먼저 보고, 실패하면 캐시로 폴백.
   (?v= 캐시버스터·HTML 업데이트가 절대 막히지 않게 하기 위함)
   ============================================================ */
const VER = 'lms-v10';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css?v=10',
  './js/data.js?v=10',
  './js/icons.js?v=10',
  './js/game.js?v=10',
  './js/sound.js?v=10',
  './js/ui.js?v=10',
  './js/battle.js?v=10',
  './js/main.js?v=10',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/title.jpg',
  './assets/town_bg.webp'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VER).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(u).catch(function () { /* 개별 실패는 무시 */ });
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VER; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 폰트·외부 CDN은 그대로 통과
  if (url.pathname.endsWith('/sw.js')) return;       // SW 자체는 캐시하지 않는다

  e.respondWith((async function () {
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        const c = await caches.open(VER);
        c.put(req, res.clone()).catch(function () {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
