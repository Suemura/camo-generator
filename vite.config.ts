import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { presetsDir, writeIndexes } from "./tools/gen-presets.mjs";
import { siteHtml } from "./tools/site-html.ts";

writeIndexes();

/** dev の起動中にプリセットを足したり消したりしたとき、一覧を作り直す */
const presetIndex: Plugin = {
  name: "preset-index",
  configureServer(server) {
    server.watcher.on("all", (event, file) => {
      if (!/^(add|unlink)$/.test(event) || !file.startsWith(presetsDir)) return;
      if (file.includes("/generated/")) return;
      try {
        writeIndexes();
      } catch (e) {
        server.config.logger.error(`プリセット一覧を作れません: ${e}`);
      }
    });
  },
};

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  plugins: [react(), presetIndex, siteHtml(alias)],
  resolve: { alias },
  css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
  // chunkSizeWarningLimit: three.js (3D プレビュー) は動的 import の別チャンクで ~700KB。初期バンドルには入らない
  // assetsInlineLimit: 日本語フォントは文字範囲ごとの多数のファイルに分かれる。小さいものを CSS に埋め込むと、
  // 使わない文字まで全員に配ることになるため、フォントは常に別ファイルにする (undefined = 既定の判定)
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 800,
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  worker: { format: "es" }, // worker 内の動的 import (digsrc) を分割チャンクにする
  // 生成テストは CPU 律速で、遅いランナーや並行作業中の手元では 1 件に 1 分以上かかることがある
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 120_000,
    // CI だけが設定する。詳しくは tests/helpers/shard-runner.ts
    runner: process.env.TEST_SHARD ? "./tests/helpers/shard-runner.ts" : undefined,
  },
});
