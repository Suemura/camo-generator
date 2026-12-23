// Service Worker の停止用。vite.config.ts で pwa({ enabled: false }) にすると sw.js の代わりに出力される。
// 既に入っている利用者のキャッシュと登録を消し、以後は通常の Web ページとして動かす (docs/03-deploy.md)。
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((n) => n.startsWith("camo-")).map((n) => caches.delete(n))),
      )
      .then(() => self.registration.unregister()),
  ),
);
