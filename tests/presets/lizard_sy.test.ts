// 弧を描く刷毛縞 (genLayered の swath)。スナップショットが見ない性質を固定する:
//   - 版ごとの面積が実測に追従し、どのシードでも 4 色がそろう
//   - 赤と緑が重なった所だけが暗い赤茶になる
//   - 縞は横に流れる
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "lizard_sy";
const W = 256;
const P = PRESETS[KEY] as Preset;
const share = (a: Uint8Array, on: number[]) =>
  a.reduce((n, v) => n + (on.includes(v) ? 1 : 0), 0) / a.length;

describe("lizard_sy の刷毛縞", () => {
  it("赤と緑の版の面積が実測に追従し、地色が残る (40 シード)", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const a = generate(KEY, W, W, seed, 1).index;
      expect(Math.abs(share(a, [1, 3]) - 0.645), `seed ${seed}`).toBeLessThan(0.03);
      expect(Math.abs(share(a, [2, 3]) - 0.565), `seed ${seed}`).toBeLessThan(0.05);
      expect(share(a, [0]), `seed ${seed}`).toBeGreaterThan(0.08);
    }
  }, 60_000);

  it("暗い赤茶は、赤と緑の版が重なった所にだけ出る", () => {
    const { marks, overprint, minFrag } = P;
    const [green, red] = marks as { color: number }[];
    const index = () => generate(KEY, W, W, 777, 1).index;
    try {
      P.minFrag = 0;
      const both = index();
      P.overprint = undefined;
      P.marks = [green];
      const g = index();
      // 版の乱数は並び順で決まるので、緑の版は消さずに地色で刷る
      P.marks = [{ ...green, color: 0 }, red];
      const r = index();
      const want = both.map((_, i) => (g[i] === 2 ? 2 : 0) + (r[i] === 1 ? 1 : 0));
      expect(both).toEqual(want);
    } finally {
      Object.assign(P, { marks, overprint, minFrag });
    }
  });

  it("縞は横に流れる: 色の境目は縦方向に多い", () => {
    for (const seed of [1234, 777, 211025]) {
      const a = generate(KEY, W, W, seed, 1).index;
      let across = 0;
      let down = 0;
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          const c = a[y * W + x];
          if (a[y * W + ((x + 1) % W)] !== c) across++;
          if (a[((y + 1) % W) * W + x] !== c) down++;
        }
      expect(down / across, `seed ${seed}`).toBeGreaterThan(1.4);
    }
  });

  testSamePictureMore(KEY);
});
