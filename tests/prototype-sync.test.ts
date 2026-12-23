// prototype/index.html は src/core/* のインライン展開ビルドで、精度検証用 Artifact の実体でもある。
// 再ビルドを忘れると古い生成コアが焼き付いたまま残り、検証環境とアプリの出力がずれる
// （実際に古い pasteBlob が残っていたことがある）。
// 生成コアを変えたら `node prototype/build.mjs` → Artifact 再デプロイまでを必ず行う。
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildIndexHtml, indexPath } from "../prototype/build.mjs";

describe("検証プロトタイプの同期", () => {
  it("prototype/index.html が src/core/* の現状と一致する (node prototype/build.mjs で再ビルドする)", () => {
    expect(readFileSync(indexPath, "utf8")).toBe(buildIndexHtml());
  });

  // 上の比較は buildIndexHtml() の出力どうしなので、ソース図案の埋め込み漏れは検出できない。
  // 埋め込んだ生成コアを単体で評価し、漏れがあれば ReferenceError になることを利用する
  it("埋め込んだ生成コアだけで全プリセットを generate() できる", () => {
    const html = buildIndexHtml("");
    const start = html.indexOf("<script>") + "<script>".length;
    // REFS より後ろは DOM を触る UI コードなので、生成コアの末尾 (registerSources の呼び出し) で切る
    const end = html.indexOf("\n", html.lastIndexOf("registerSources({"));
    const { PRESETS, generate } = new Function(
      `${html.slice(start, end)}\nreturn { PRESETS, generate };`,
    )() as typeof import("../src/core/camo.js");

    for (const key of Object.keys(PRESETS) as (keyof typeof PRESETS)[]) {
      expect(() => generate(key, 64, 64, 1234, 1.0), key).not.toThrow();
    }
  });
});
