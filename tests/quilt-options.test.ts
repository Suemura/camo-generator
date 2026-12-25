// クイルト系の任意オプション (topTurn / fragK) の回帰ガード。
// どちらも既定では無効で、持たないプリセットの出力を変えないことが前提。
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

/** 値 v の 4 連結成分 (トーラス) のうち、面積が max 未満のものを数える */
function smallComponents(index: Uint8Array, w: number, h: number, max: number): number {
  const seen = new Uint8Array(w * h);
  let count = 0;
  for (let start = 0; start < w * h; start++) {
    if (seen[start]) continue;
    const v = index[start];
    const stack = [start];
    seen[start] = 1;
    let n = 0;
    while (stack.length) {
      const i = stack.pop() as number;
      n++;
      const x = i % w;
      const y = (i / w) | 0;
      for (const j of [
        y * w + ((x + 1) % w),
        y * w + ((x + w - 1) % w),
        ((y + 1) % h) * w + x,
        ((y + h - 1) % h) * w + x,
      ]) {
        if (!seen[j] && index[j] === v) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (n < max) count++;
  }
  return count;
}

describe("クイルトの任意オプション", () => {
  it("topTurn / fragK を持つのは vegetato と taz83 だけ", () => {
    const keys = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].topTurn !== undefined || PRESETS[k].fragK !== undefined,
    );
    expect(keys).toEqual(["vegetato", "taz83"]);
  });

  it("vegetato は既定の下限 (110px²) 未満の飛沫を残し、woodland は残さない", () => {
    const veg = generate("vegetato", 512, 512, 211025, 1.0).index;
    const m81 = generate("woodland", 512, 512, 211025, 1.0).index;
    expect(smallComponents(veg, 512, 512, 100)).toBeGreaterThan(10);
    expect(smallComponents(m81, 512, 512, 100)).toBeLessThan(5);
  });

  // カーキの塊はソースの端に偏る。パッチが大きすぎると中心が届かず、低スケールや横長で消える
  it.each([
    [512, 512, 0.5],
    [768, 256, 1.0],
  ])("vegetato のカーキは %ix%i・scale %f でも消えない", (w, h, scale) => {
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate("vegetato", w, h, seed, scale);
      const khaki = index.reduce((n, v) => n + (v === 0 ? 1 : 0), 0);
      expect(khaki / index.length).toBeGreaterThan(0.01);
    }
  });
});
