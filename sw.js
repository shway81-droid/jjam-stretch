// sw.js - 오프라인 지원 서비스 워커 (jjam 전략 재사용)
//
// - 앱 셸(루트/index.html)과 데이터 JSON, manifest → Network-First
//   (NETWORK_TIMEOUT_MS 내 응답 없으면 캐시 폴백) → 배포 즉시 반영
// - 그 외 정적 파일(css/js/favicon) → Cache-First (빠른 로딩 + 오프라인)
//   배포 시 CACHE_NAME이 커밋 SHA로 자동 치환되므로 수동 버전 범프 불필요.

// 배포 시 .github/workflows/pages.yml이 이 값을 커밋 SHA로 자동 치환한다.
const CACHE_NAME = 'jjam-stretch-7c0c69b';

const NETWORK_TIMEOUT_MS = 3000;

const PRECACHE = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/data.js',
  './js/store.js',
  './js/random.js',
  './js/figures.js',
  './js/player.js',
  './js/roulette.js',
  './js/audio.js',
  './data/exercises.json',
  './data/presets.json',
  './favicon.svg',
  './manifest.json',
];

// 항상 네트워크 우선으로 확인할 경로 (신선도가 중요한 파일)
const NETWORK_FIRST = ['/', '/index.html', '/data/exercises.json', '/data/presets.json', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isNetworkFirst(url) {
  const path = new URL(url).pathname;
  return NETWORK_FIRST.some((p) => path === p || path.endsWith(p));
}

function networkWithTimeout(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS);
    fetch(request).then((res) => {
      clearTimeout(timer);
      resolve(res);
    }, (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith(self.location.origin)) return;

  if (isNetworkFirst(request.url)) {
    event.respondWith(
      networkWithTimeout(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }))
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return res;
      });
    })
  );
});
