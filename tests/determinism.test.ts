// 決定性テスト: 同一シード → 同一 index マップ。生成結果が変わればここが落ちる。
// 意図した変更なら目視確認のうえスナップショットを更新する (vitest -u)。新しい知見は docs/01-tech-verification.md へ。
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey, registerSources } from "../src/core/camo.js";
import * as digsrc from "../src/core/digsrc.js";

registerSources(digsrc);

const keys = Object.keys(PRESETS) as PresetKey[];
// 1 回の生成が重いので、比較の片側は使い回す。もう片側は毎回作り直す
const cache = new Map<PresetKey, Uint8Array>();
function base(key: PresetKey): Uint8Array {
  const index = cache.get(key) ?? generate(key, 256, 256, 1234, 1.0).index;
  cache.set(key, index);
  return index;
}
const sha = (u8: Uint8Array) => createHash("sha1").update(u8).digest("hex");

describe("generate() は決定的", () => {
  for (const key of keys) {
    it(`${key}: 同一シードで同一出力`, () => {
      const a = base(key);
      const b = generate(key, 256, 256, 1234, 1.0).index;
      expect(a).toEqual(b);
      expect(a.length).toBe(256 * 256);
      // layered と scales は n 以上を 2 色の中間に使う (上限は tests/layered.test.ts と tests/presets/kryptek.test.ts)
      if (!["layered", "scales"].includes(PRESETS[key].kind))
        expect(Math.max(...a)).toBeLessThan(PRESETS[key].colors.length);
    });
    // アプリの Worker は常に progress を渡し、render.mjs やスナップショットは渡さない。
    // 進捗用の変数が生成に混ざると、検証した絵とアプリの絵が食い違う
    it(`${key}: progress の有無で出力が変わらない`, () => {
      const plain = generate(key, 128, 128, 1234, 1.0);
      const withProgress = generate(key, 128, 128, 1234, 1.0, { progress: () => {} });
      expect(sha(withProgress.index)).toBe(sha(plain.index));
    });
    it(`${key}: 異なるシードで異なる出力`, () => {
      expect(sha(base(key))).not.toBe(sha(generate(key, 256, 256, 777, 1.0).index));
    });
  }
  it("cce は woodland と同一ソースでも srcAspect で別出力になる", () => {
    // 同じ m81 ソース・同じ kBase。差は srcAspect (横伸長) と patchR だけ。
    // 異方サンプリングが無効化されると両者が一致してしまうため、その回帰を検知する
    expect(sha(base("cce"))).not.toBe(sha(base("woodland")));
  });
  // 1 プリセット 1 ファイル。1 つにまとめると、プリセットを足す PR どうしが必ず衝突する
  it.each(keys)("%s: index マップのハッシュ (回帰スナップショット)", async (key) => {
    // 使い回さず作り直す。先に走った別プリセットの生成が共有状態を壊す回帰も、ここで検知する
    const hash = sha(generate(key, 256, 256, 1234, 1.0).index);
    await expect(`${hash}\n`).toMatchFileSnapshot(`./__snapshots__/presets/${key}.sha1`);
  });
  it("消したプリセットのハッシュが残っていない (回帰スナップショット)", () => {
    const files = readdirSync(new URL("./__snapshots__/presets", import.meta.url));
    const known = new Set(keys.map((k) => `${k}.sha1`));
    expect(files.filter((f) => !known.has(f))).toEqual([]);
  });
});
