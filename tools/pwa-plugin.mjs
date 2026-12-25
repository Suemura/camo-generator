// Service Worker (src/sw/sw.js) にビルド ID と取得対象の一覧を埋めて dist/sw.js に出す Vite プラグイン。
// 本番ビルドだけで動く。開発サーバーでは <meta name="build-id"> が無いため登録もされない (src/lib/pwa.ts)。
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const PLACEHOLDER = "__BUILD_ID__";
const SW_DIR = path.resolve(import.meta.dirname, "../src/sw");

/**
 * dist のファイルをどう扱うか。
 * precache = Service Worker の導入時に全部取得 / lazy = 使った時点で取得 / skip = 保存しない
 * @param {string} file dist からの相対パス ("/" 区切り)
 * @returns {"precache" | "lazy" | "skip"}
 */
export function classify(file) {
  if (file.startsWith("3d/")) return "lazy";
  if (file === "_headers" || file === "sw.js" || file.endsWith(".map")) return "skip";
  // アイコンは導入時に OS 側が持つ
  if (file.startsWith("icons/")) return "skip";
  // フォント: 対応ブラウザは woff2 だけを読む。文字の範囲は日英の UI で使う latin と、
  // 矢印・記号が入る symbols / math に絞る (他の範囲はオフラインでは代替フォントになる)
  if (file.endsWith(".woff")) return "skip";
  if (file.endsWith(".woff2")) {
    return /-(latin|symbols|math)-\d+-normal-/.test(file) ? "precache" : "skip";
  }
  return "precache";
}

const sha = (data) => createHash("sha256").update(data).digest("hex").slice(0, 16);

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join("/")];
  });
}

/** dist を走査して sw.js を書き、index.html にビルド ID を入れる */
export function writeServiceWorker(dist) {
  const template = fs.readFileSync(path.join(SW_DIR, "sw.js"), "utf8");
  /** @type {Record<"precache" | "lazy", [string, string][]>} */
  const list = { precache: [], lazy: [] };
  let bytes = 0;
  for (const file of walk(dist).sort()) {
    const kind = classify(file);
    if (kind === "skip") continue;
    const data = fs.readFileSync(path.join(dist, file));
    if (kind === "precache") bytes += data.length;
    list[kind].push([file === "index.html" ? "/" : `/${file}`, sha(data)]);
  }
  // 中身から決める ID なので、配信物が同じなら sw.js も同じになり更新通知は出ない。
  // _headers も含める (CSP はキャッシュしたレスポンスに付いて残るため、変えたら取り直させる)
  const headers = fs.readFileSync(path.join(dist, "_headers"));
  const build = sha(JSON.stringify(list) + template + headers);

  const html = path.join(dist, "index.html");
  fs.writeFileSync(html, fs.readFileSync(html, "utf8").replace(PLACEHOLDER, build));
  fs.writeFileSync(
    path.join(dist, "sw.js"),
    template
      .replace("__BUILD__", build)
      .replace("__PRECACHE__", JSON.stringify(list.precache))
      .replace("__LAZY__", JSON.stringify(list.lazy)),
  );
  return { build, files: list.precache.length, bytes };
}

/** @returns {import("vite").Plugin} */
export function pwa({ enabled = true } = {}) {
  let dist = "";
  return {
    name: "camo-pwa",
    apply: "build",
    configResolved(config) {
      dist = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml() {
      if (!enabled) return [];
      return [{ tag: "meta", attrs: { name: "build-id", content: PLACEHOLDER }, injectTo: "head" }];
    },
    // closeBundle は失敗したビルドでも呼ばれるので、書き出しに成功したときだけのフックを使う
    writeBundle() {
      if (!enabled) {
        fs.copyFileSync(path.join(SW_DIR, "sw-kill.js"), path.join(dist, "sw.js"));
        return;
      }
      const { build, files, bytes } = writeServiceWorker(dist);
      console.log(
        `sw.js: build ${build}, precache ${files} files / ${(bytes / 1e6).toFixed(2)} MB`,
      );
    },
  };
}
