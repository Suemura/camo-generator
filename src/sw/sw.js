// オフライン動作の Service Worker。ビルド時に tools/pwa-plugin.mjs が __…__ を埋めて dist/sw.js に出力する。
// 方針: 1 ビルド = 1 キャッシュ。index.html からチャンクまで同じビルドのものだけを返し、新旧を混ぜない。
// 新しいビルドは裏で取得して待機し、利用者が選ぶか全タブが閉じるまで切り替えない。
const BUILD = "__BUILD__";
/** 起動時に全部取得するファイル: パス → SHA-256 (先頭 16 桁)。index.html は "/" で持つ */
const PRECACHE = new Map(__PRECACHE__);
/** 使った時点で取得するファイル (3D の素材) */
const LAZY = new Map(__LAZY__);

const APP_PREFIX = "camo-app-";
const APP_CACHE = APP_PREFIX + BUILD;
// 3D の素材は大きいのでビルドをまたいで使い回し、中身が変わったものだけ捨てる
const LAZY_CACHE = "camo-lazy";

self.addEventListener("install", (e) => e.waitUntil(precache()));
self.addEventListener("activate", (e) =>
  e.waitUntil(Promise.all([self.clients.claim(), cleanup(), dropStaleLazy()])),
);
self.addEventListener("message", (e) => {
  if (e.data === "skip-waiting") e.waitUntil(self.skipWaiting());
  if (e.data === "cleanup") e.waitUntil(cleanup());
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    // 画面の URL だけ index.html を返す。画像などを直接開いたときは素通し
    if (!/\.[^/]+$/.test(url.pathname) || url.pathname === "/index.html") {
      e.respondWith(fromApp("/", request));
    }
  } else if (LAZY.has(url.pathname)) {
    e.respondWith(fromLazy(url.pathname, e));
  } else if (PRECACHE.has(url.pathname) || url.pathname.startsWith("/assets/")) {
    e.respondWith(fromApp(url.pathname, request));
  }
});

async function precache() {
  // 切り戻しでは、同じ版を開いたままのタブのために残してあるキャッシュが既にあることがある
  const existed = await caches.has(APP_CACHE);
  const cache = await caches.open(APP_CACHE);
  const results = await Promise.allSettled(
    [...PRECACHE].map(async ([path, hash]) => {
      // no-cache = ETag で確認し、変わっていなければ HTTP キャッシュを使う (初回表示で読んだ分や前の版と重ねて転送しない)
      const res = await fetch(path, { cache: "no-cache" });
      // 配信側は無いファイルにも 200 で index.html を返し、デプロイ中は新旧が混ざりうる。中身が一致したものだけ入れる
      if (!res.ok || !(await matches(path, hash, res.clone()))) {
        throw new Error(`precache mismatch: ${path}`);
      }
      await cache.put(path, res);
    }),
  );
  // 1 つでも欠けたら導入しない。今の版のまま動き続け、次の機会に取り直す
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    if (!existed) await caches.delete(APP_CACHE).catch(() => {});
    throw failed.reason;
  }
}

async function matches(path, hash, res) {
  // index.html は配信側が解析タグなどを挿しうるため、ハッシュではなくビルド ID で見る
  if (path === "/") return (await res.text()).includes(`content="${BUILD}"`);
  return (await sha256(res)) === hash;
}

async function sha256(res) {
  const digest = await crypto.subtle.digest("SHA-256", await res.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

/** 保存済みのレスポンスを探す。ブラウザ側の保存領域が壊れて例外になっても、無かったものとしてネットワークへ回す */
async function lookup(path, options) {
  try {
    return await caches.match(path, { ignoreVary: true, ...options });
  } catch {
    return undefined;
  }
}

async function fromApp(path, request) {
  // 自分の版に無ければ、まだ開いている古いタブのために残してある版からも探す
  const hit =
    (await lookup(path, { cacheName: APP_CACHE })) ??
    (path === "/" ? undefined : await lookup(path));
  return hit ?? fetch(request);
}

async function fromLazy(path, event) {
  const hit = await lookup(path, { cacheName: LAZY_CACHE });
  if (hit) return hit;
  const res = await fetch(event.request);
  // 容量不足などで保存できなくても表示は続ける
  event.waitUntil(saveLazy(path, res.clone()).catch(() => {}));
  return res;
}

async function saveLazy(path, res) {
  // デプロイの切り替わり中は別の版の中身が返りうる。この版のものだけ残す
  if (!res.ok || (await sha256(res.clone())) !== LAZY.get(path)) return;
  const cache = await caches.open(LAZY_CACHE);
  await cache.put(path, res);
}

/** 使われていない版のキャッシュを消す。開いているページは自分の版の Web Lock を持つ (src/lib/pwa.ts) */
async function cleanup() {
  const names = await caches.keys();
  const { held } = await navigator.locks.query();
  // 次の版を取得中・待機中なら触らない (そのキャッシュは次の版のもの)
  if (self.registration.installing || self.registration.waiting) return;
  const inUse = new Set([APP_CACHE, ...held.map((l) => l.name)]);
  await Promise.all(
    names.filter((n) => n.startsWith(APP_PREFIX) && !inUse.has(n)).map((n) => caches.delete(n)),
  );
}

async function dropStaleLazy() {
  const cache = await caches.open(LAZY_CACHE);
  for (const request of await cache.keys()) {
    const hash = LAZY.get(new URL(request.url).pathname);
    // 読み出せないものも捨てて取り直す
    const saved = await cache
      .match(request)
      .then((res) => res && sha256(res))
      .catch(() => undefined);
    if (!saved || saved !== hash) await cache.delete(request);
  }
}
