// prototype/build.mjs は src/core/* と src/presets/* を 1 つの HTML にインライン展開する。
// 精度検証用 Artifact の実体なので、展開漏れがあると検証環境だけが壊れる。
import { describe, expect, it } from "vitest";
import { buildIndexHtml } from "../prototype/build.mjs";
import { PRESETS as corePresets } from "../src/core/camo.js";

describe("検証プロトタイプの同期", () => {
  // 埋め込んだ生成コアを単体で評価し、漏れがあれば ReferenceError になることを利用する
  it("埋め込んだ生成コアだけで全プリセットを generate() できる", () => {
    const html = buildIndexHtml("");
    const start = html.indexOf("<script>") + "<script>".length;
    // REFS より後ろは DOM を触る UI コードなので、生成コアの末尾 (registerSources の呼び出し) で切る
    const end = html.indexOf("\n", html.lastIndexOf("registerSources({"));
    const { PRESETS, generate, toRGBA } = new Function(
      `${html.slice(start, end)}\nreturn { PRESETS, generate, toRGBA };`,
    )() as typeof import("../src/core/camo.js");

    expect(PRESETS).toEqual(corePresets);
    for (const key of Object.keys(PRESETS) as (keyof typeof PRESETS)[]) {
      expect(() => generate(key, 64, 64, 1234, 1.0), key).not.toThrow();
    }
    const palette = PRESETS.woodland.colors.map((c) => c.hex);
    expect(toRGBA(generate("woodland", 64, 64, 1234, 1), palette)).toHaveLength(64 * 64 * 4);
  });
});
