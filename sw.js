// 서비스 워커: 홈 화면 앱 설치 조건 + 구글 글꼴 캐시.
// 글꼴(CSS·woff2)은 바뀌지 않으니 한 번 받으면 기기에 두고 바로 씀 (cache-first) → 다시 열 때 글꼴 기다림이 없음.
// 그 밖의 요청(페이지·스크립트·Apps Script)은 건드리지 않고 그대로 네트워크로.
// shortcut: 페이지·스크립트는 캐시 안 함 (배포 직후 옛 화면이 보이지 않게), 오프라인이 필요해지면 그때 추가
const FONT_CACHE = 'fonts-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  e.respondWith(caches.open(FONT_CACHE).then(async cache => {
    const hit = await cache.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone()); // 글꼴 CSS 는 no-cors 라 opaque 로 옴
    return res;
  }));
});
