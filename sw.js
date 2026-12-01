// 설치 가능 조건용 최소 서비스 워커: 요청은 그대로 네트워크로 보낸다.
// shortcut: 오프라인 캐시 없음, 오프라인에서 열어야 하면 그때 캐시 추가
self.addEventListener('fetch', () => {});
