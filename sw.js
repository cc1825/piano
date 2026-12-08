/* ============================================================
   sw.js — 오프라인 실행 · 홈 화면 설치를 위한 서비스 워커
   · 앱 셸(HTML·CSS·JS·아이콘·피아노 음원)을 미리 저장합니다.
   · HTML 이동(navigation)은 network-first → 새 배포가 바로 반영됩니다.
   · 그 밖의 같은 출처 자원은 stale-while-revalidate → 빠르게 열고,
     뒤에서 조용히 새 버전으로 바꿔 둡니다.
   · VERSION을 올리면 예전 캐시는 activate에서 지웁니다.
   ============================================================ */

const VERSION = 'piano-v1-2026-12-08b';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './css/style.css',
  './js/app.js',
  './js/store.js',
  './js/audio.js',
  './js/ui.js',
  './js/overlay.js',
  './js/keyboard.js',
  './js/staff.js',
  './js/rhythm.js',
  './js/scoreline.js',
  './js/metronome.js',
  './js/repertoire.js',
  './js/concept-extra.js',
  './js/activities.js',
  './js/activities-extra.js',
  './js/activities-week3.js',
  './js/activities-late.js',
  './js/curriculum/index.js',
  './js/curriculum/builder.js',
  './js/screens/home.js',
  './js/screens/lesson.js',
  './js/screens/explore.js',
  './js/screens/record.js',
  './js/screens/song.js',
  './audio/C3.mp3',
  './audio/Ds3.mp3',
  './audio/Fs3.mp3',
  './audio/A3.mp3',
  './audio/C4.mp3',
  './audio/Ds4.mp3',
  './audio/Fs4.mp3',
  './audio/A4.mp3',
  './audio/C5.mp3',
  './audio/Ds5.mp3',
  './audio/Fs5.mp3',
  './audio/LICENSES.txt',
];

/* 주차 파일은 이름이 많아 data로 한 번에 받아 둡니다. */
for (let w = 1; w <= 14; w++) SHELL.push(`./js/curriculum/week${w}.js`);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // 한 파일이 실패해도 설치 자체가 무너지지 않게 하나씩 담습니다.
    await Promise.all(SHELL.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res.clone());
      } catch (e) { /* 오프라인 설치 등 — 다음 요청 때 다시 시도 */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((k) => !k.startsWith(VERSION))
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isCacheable(req, res) {
  if (!res || !res.ok) return false;
  if (req.method !== 'GET') return false;
  const type = res.type;
  return type === 'basic' || type === 'cors' || type === 'default';
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 화면 이동: 네트워크 먼저 (새 배포 반영), 실패하면 저장된 index.html */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put('./index.html', fresh.clone()).catch(() => {});
        return fresh;
      } catch (e) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  /* 그 밖의 정적 자원: 저장본을 바로 주고, 뒤에서 새것으로 갱신 */
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: false });
    const network = fetch(req).then(async (res) => {
      if (isCacheable(req, res)) {
        const cache = await caches.open(SHELL_CACHE);
        cache.put(req, res.clone()).catch(() => {});
      }
      return res;
    }).catch(() => null);
    if (cached) return cached;
    const fresh = await network;
    return fresh || Response.error();
  })());
});
