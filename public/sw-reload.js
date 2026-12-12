// 서비스 워커에 포함되는 스크립트 (vite.config.js의 workbox.importScripts)
// 새 버전이 배포되면 이미 열려 있던 옛 화면을 한 번 새로고침합니다.
// 이 처리가 없으면 배포 후 처음 열 때 저장된 옛 버전이 그대로 표시됩니다.
let isUpdate = false;

self.addEventListener('install', () => {
    isUpdate = Boolean(self.registration.active); // 처음 설치할 때는 새로고침하지 않음
});

self.addEventListener('activate', (event) => {
    if (!isUpdate) return;
    event.waitUntil((async () => {
        await self.clients.claim();
        const pages = await self.clients.matchAll({ type: 'window' });
        // navigate를 기다리면 활성화가 끝나지 않으므로 await하지 않습니다.
        pages.forEach((page) => page.navigate(page.url).catch(() => {}));
    })());
});
