// ソース図案をやめて計算で描く 4 柄 (陸自 2 型 / DPM / デザート DPM / TAZ 83)。スナップショットが見ない性質を固定する:
//   - 面積比の平均が狙いの値から外れない。色は、模様を細かくしても消えない
//   - TAZ 83 の緑・赤の毛羽は下を向く
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const W = 512;
const share = (key: PresetKey, seed: number, scale: number) => {
  const { index } = generate(key, W, W, seed, scale);
  const c = PRESETS[key].colors.map(() => 0);
  for (const v of index) c[v] += 1 / index.length;
  return c;
};

const AREA: Partial<Record<PresetKey, number[]>> = {
  jgsdf2: [0.26, 0.39, 0.23, 0.12],
  dpm: [0.25, 0.25, 0.35, 0.15],
  ddpm: [0.49, 0.51],
  taz83: [0.016, 0.28, 0.155, 0.15, 0.095, 0.3],
};

for (const [key, want] of Object.entries(AREA) as [PresetKey, number[]][]) {
  describe(`${key} の図案`, () => {
    it("面積比の平均が狙いの値に収まる", () => {
      const mean = want.map(() => 0);
      for (let s = 1; s <= 6; s++)
        share(key, s * 137, 1).forEach((v, i) => {
          mean[i] += v / 6;
        });
      want.forEach((v, i) => {
        expect(Math.abs(mean[i] - v), `color ${i}: ${mean[i]}`).toBeLessThan(Math.min(0.04, v / 2));
      });
    }, 30_000);

    it("模様を細かくしても全色が残る", () => {
      share(key, 1234, 5).forEach((v, i) => {
        expect(v, `color ${i}`).toBeGreaterThan(want[i] / 2);
      });
    }, 30_000);

    testSamePictureMore(key);
  });
}

describe("taz83 の毛羽", () => {
  /** 幅 6px 未満でタンへ突き出た歯の画素を、根元の向き (上 = 下向きの歯) で数える */
  const teeth = (index: Uint8Array) => {
    const at = (x: number, y: number) => index[((y + W) % W) * W + ((x + W) % W)];
    let down = 0;
    let up = 0;
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const v = at(x, y);
        if ((v !== 2 && v !== 3) || at(x - 3, y) !== 1 || at(x + 3, y) !== 1) continue;
        const rootAt = (dy: number) => [-3, 0, 3].every((dx) => at(x + dx, y + dy) === v);
        if (rootAt(-5) && !rootAt(5)) down++;
        if (rootAt(5) && !rootAt(-5)) up++;
      }
    return { down, up };
  };

  it("下向きが優勢", () => {
    for (const seed of [1234, 777, 211025]) {
      const { down, up } = teeth(generate("taz83", W, W, seed, 1).index);
      expect(down, `seed=${seed}: down=${down} up=${up}`).toBeGreaterThan(up * 2);
    }
  });
});
