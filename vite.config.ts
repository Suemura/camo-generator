import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  css: { preprocessorOptions: { scss: { api: "modern-compiler" } } },
  // chunkSizeWarningLimit: three.js (3D プレビュー) は動的 import の別チャンクで ~700KB。初期バンドルには入らない
  // assetsInlineLimit: 日本語フォントは文字範囲ごとの多数のファイルに分かれる。小さいものを CSS に埋め込むと、
  // 使わない文字まで全員に配ることになるため、フォントは常に別ファイルにする (undefined = 既定の判定)
  build: {
    target: "es2022",
    sourcemap: true,
    chunkSizeWarningLimit: 800,
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
  },
  worker: { format: "es" }, // worker 内の動的 import (digsrc) を分割チャンクにする
  // 生成テストは CPU 律速で GitHub Actions ランナーでは 5〜12 秒かかる（既定 5 秒だと落ちる）
  test: { environment: "node", include: ["tests/**/*.test.ts"], testTimeout: 60_000 },
});
