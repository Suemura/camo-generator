// 縞と筆の束の版 (genLayered の tiger / plume / twin / rake)。スナップショットが見ない性質を固定する:
//   - 面積比が実測に追従する。細線の色は、模様を細かくしても消えない
//   - 対の筆跡 (twin) は、筆の束のある所にだけ、指定した色で刷られる
//   - 図案は横に流れる
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset, type PresetKey } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const W = 512;
const N = W * W;
const share = (a: Uint8Array) => {
  const c = [0, 0, 0, 0];
  for (const v of a) c[v] += 1 / a.length;
  return c;
};

// 面積比の実測。タイガーストライプは参照の写真が袖の一部なので、黒だけを布の写真の下限に合わせる
const MEASURED: Partial<Record<PresetKey, (number | null)[]>> = {
  tigerstripe: [null, null, null, 0.45],
  tigerstripe_ec: [0.09, 0.1, 0.37, 0.44],
  brushstroke: [0.25, 0.3, 0.27, 0.18],
};

for (const [key, want] of Object.entries(MEASURED) as [PresetKey, (number | null)[]][]) {
  describe(`${key} の筆致`, () => {
    it("面積比の平均が実測に追従する", () => {
      const mean = [0, 0, 0, 0];
      for (let s = 1; s <= 6; s++)
        share(generate(key, W, W, s * 137, 1).index).forEach((v, i) => {
          mean[i] += v / 6;
        });
      want.forEach((v, i) => {
        if (v != null) expect(Math.abs(mean[i] - v), `color ${i}: ${mean[i]}`).toBeLessThan(0.05);
        else expect(mean[i], `color ${i}`).toBeGreaterThan(0.05);
      });
    }, 30_000);

    it("模様を細かくしても 4 色が残る", () => {
      for (const v of share(generate(key, W, W, 1234, 5).index)) expect(v).toBeGreaterThan(0.03);
    }, 30_000);

    testSamePictureMore(key);
  });
}

describe("tigerstripe の対の筆跡", () => {
  const P = PRESETS.tigerstripe as Preset & { marks: { twin?: { color: number } }[] };

  it("twin を外すと、淡い筆跡だけが下の色に戻る", () => {
    for (const seed of [1234, 777, 211025]) {
      const on = generate("tigerstripe", W, W, seed, 1).index;
      const { marks } = P;
      P.marks = marks.map((m) => ({ ...m, twin: undefined }));
      let off: Uint8Array;
      try {
        off = generate("tigerstripe", W, W, seed, 1).index;
      } finally {
        P.marks = marks;
      }
      let pale = 0;
      let other = 0;
      on.forEach((v, i) => {
        if (v === off[i]) return;
        if (v === 0) pale++;
        else other++;
      });
      expect(pale / N, `seed ${seed}`).toBeGreaterThan(0.02);
      expect(other / pale).toBeLessThan(0.05); // 残りは、欠片除去の結果が変わる所だけ
    }
  });

  it("縞は横に流れる (横の色の変わり目が、縦の半分より少ない)", () => {
    const a = generate("tigerstripe", W, W, 1234, 1).index;
    const black = (x: number, y: number) => a[(y % W) * W + (x % W)] === 3;
    let across = 0;
    let down = 0;
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        if (black(x, y) !== black(x + 1, y)) across++;
        if (black(x, y) !== black(x, y + 1)) down++;
      }
    expect(across / down).toBeLessThan(0.5);
  });
});
