// 筆跡と面の版 (genLayered の petal / swipe / spray / trap)。スナップショットが見ない性質を固定する:
//   - 面積比が実測に追従し、模様を細かくしても細い線や粒の太りで崩れない
//   - 版の重なりの帯は、藤色とオリーブの境にだけ出る
//   - 塊の中の小判形 (葉脈と同じ仕組みで刷る) は、塊の内側に収まる
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "brush77ph";
const W = 512;
const N = W * W;
const P = PRESETS[KEY] as Preset;
type Mark = { color: number; trap?: unknown; vein?: { color: number } };

const share = (a: Uint8Array) => {
  const c = new Array(P.colors.length).fill(0);
  for (const v of a) c[v] += 1 / a.length;
  return c;
};
/** marks を差し替えて生成し、元に戻す */
function withMarks(edit: (m: Mark) => Mark, seed: number): Uint8Array {
  const { marks } = P;
  P.marks = (marks as Mark[]).map(edit);
  try {
    return generate(KEY, W, W, seed, 1).index;
  } finally {
    P.marks = marks;
  }
}

describe("brush77ph の面と筆跡", () => {
  // 実測: カーキ 0.12 / 藤色 0.16 / オリーブ 0.28 / 緑 0.13 / 赤茶 0.14 / 黒に近い茶 0.17
  const MEASURED = [0.12, 0.16, 0.28, 0.13, 0.14, 0.17];
  for (const [scale, seeds] of [
    [1, 8],
    [2, 4],
    [5, 1],
  ] as const)
    it(`scale ${scale}: 面積比の平均が実測に追従する`, () => {
      const mean = new Array(P.colors.length).fill(0);
      for (let s = 1; s <= seeds; s++)
        share(generate(KEY, W, W, s * 137, scale).index).forEach((v, i) => {
          mean[i] += v / seeds;
        });
      MEASURED.forEach((v, i) => {
        expect(Math.abs(mean[i] - v), `color ${i}: ${mean[i]}`).toBeLessThan(0.05);
      });
    }, 30_000);

  it("重なりの帯は、もとのオリーブの面の縁だけを塗り替える", () => {
    for (const seed of [1234, 777, 211025]) {
      const on = generate(KEY, W, W, seed, 1).index;
      const off = withMarks((m) => ({ ...m, trap: undefined }), seed);
      let band = 0;
      let wrong = 0;
      on.forEach((v, i) => {
        if (v === 6) {
          band++;
          if (off[i] !== 2) wrong++;
        }
      });
      expect(band / N).toBeGreaterThan(0.001);
      expect(band / N).toBeLessThan(0.03);
      expect(wrong / band).toBeLessThan(0.02);
    }
  });

  it("小判形と筆の抜けは、同じ版の塊の上にだけ刷られる", () => {
    for (const seed of [1234, 777, 211025]) {
      const on = generate(KEY, W, W, seed, 1).index;
      const off = withMarks((m) => ({ ...m, vein: undefined }), seed);
      let cut = 0;
      on.forEach((v, i) => {
        if (v === off[i]) return;
        cut++;
        // 抜け (地の色) は藤色・赤茶・黒に近い茶の上、小判形 (緑) は黒に近い茶の上
        expect(v === 0 ? [1, 4, 5] : [5]).toContain(off[i]);
        expect([0, 3]).toContain(v);
      });
      expect(cut / N).toBeGreaterThan(0.003);
    }
  });

  testSamePictureMore(KEY);
});
