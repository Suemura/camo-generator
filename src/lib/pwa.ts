// Service Worker (src/sw/sw.js) の登録と更新の検知。勝手には再読み込みせず、切り替える操作を呼び出し側へ渡す。
const CHECK_INTERVAL = 60 * 60 * 1000;

/**
 * 登録して更新を見張る。新しい版が使えるようになったら onReady に「切り替えて再読み込みする」関数を渡す。
 * アプリの起動時に 1 回だけ呼ぶ。開発サーバーと停止用ビルドには build-id が無いので何もしない。
 */
export function watchUpdate(onReady: (apply: () => void) => void): void {
  const build = document.querySelector<HTMLMetaElement>('meta[name="build-id"]')?.content;
  if (!build || !("serviceWorker" in navigator)) return;
  holdBuild(build);
  const start = () => {
    // 登録できない環境 (プライベートモード等) では通常の Web ページとして動かす
    register(onReady).catch((e) => console.warn("service worker:", e));
  };
  // 初回表示と最初の生成を、まとめての取得より優先する
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

/**
 * 開いている間、自分の版のキャッシュを消させない印 (Web Lock) を持つ。別のタブが先に新しい版へ切り替えても、
 * このタブがあとから読むチャンクが残る。タブが閉じればブラウザが自動で外す。
 */
function holdBuild(build: string) {
  let release: (() => void) | undefined;
  const hold = () => {
    navigator.locks
      ?.request(
        `camo-app-${build}`,
        { mode: "shared" },
        () => new Promise<void>((r) => (release = r)),
      )
      .catch(() => {});
  };
  hold();
  // Lock を持ったままだと「戻る」での即時復元 (bfcache) の対象外になるので、離れるときに外して戻ったら持ち直す
  window.addEventListener("pagehide", () => release?.());
  window.addEventListener("pageshow", (e) => e.persisted && hold());
}

async function register(onReady: (apply: () => void) => void) {
  const sw = navigator.serviceWorker;
  let controlled = !!sw.controller;
  let applying = false;
  sw.addEventListener("controllerchange", () => {
    if (applying) window.location.reload();
    // 別のタブが切り替えた。このタブは古い版のまま動き続けるので、再読み込みの案内だけ出す
    else if (controlled) onReady(() => window.location.reload());
    controlled = true; // 初回の導入では何も知らせない
  });

  const reg = await sw.register("/sw.js", { updateViaCache: "none" });
  const notifyIfWaiting = () => {
    if (!reg.waiting || !reg.active) return;
    onReady(() => {
      applying = true;
      if (reg.waiting) reg.waiting.postMessage("skip-waiting");
      else window.location.reload();
    });
  };
  const track = () => reg.installing?.addEventListener("statechange", notifyIfWaiting);
  track();
  reg.addEventListener("updatefound", track);
  notifyIfWaiting();

  // 開きっぱなしのタブでも更新に気づけるように、戻ってきたときに確かめる
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - checked < CHECK_INTERVAL) return;
    checked = Date.now();
    reg.update().catch(() => {}); // オフライン
  });

  (await sw.ready).active?.postMessage("cleanup");
}
