// 塊を二重に囲む縁取り (genLayered の rims) と面積比。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "eichenlaub";
const W = 512;
const [GREY, MAUVE, DARK, BROWN, GREEN] = [0, 1, 2, 3, 4];
const P = PRESETS[KEY] as Preset & { marks: { rims?: unknown }[] };
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

/** 緑の輪郭のうち、相手が match の色である割合 */
function touching(a: Uint8Array, match: number[]) {
  let all = 0;
  let hit = 0;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      if (a[y * W + x] !== GREEN) continue;
      for (const [dx, dy] of [
        [1, 0],
        [W - 1, 0],
        [0, 1],
        [0, W - 1],
      ]) {
        const q = a[((y + dy) % W) * W + ((x + dx) % W)];
        if (q === GREEN) continue;
        all++;
        hit += +match.includes(q);
      }
    }
  return hit / all;
}

describe("eichenlaub の縁取り", () => {
  it("緑の輪郭はほとんど茶か暗緑に接し、rims を外すと地に直に接する", () => {
    const { marks } = P;
    for (const seed of [1234, 777, 211025]) {
      const a = generate(KEY, W, W, seed, 1).index;
      expect(touching(a, [GREY, MAUVE]), `seed ${seed}`).toBeLessThan(0.15);
      P.marks = marks.map((M) => ({ ...M, rims: undefined }));
      try {
        const b = generate(KEY, W, W, seed, 1).index;
        expect(touching(b, [GREY, MAUVE]), `seed ${seed} / rims なし`).toBeGreaterThan(0.5);
        expect(share(b, GREEN)).toBeCloseTo(share(a, GREEN), 1);
      } finally {
        P.marks = marks;
      }
    }
  });

  it("緑が最大で、どの色も残る (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, W, W, seed, 1).index;
      expect(share(a, GREEN), `seed ${seed}`).toBeGreaterThan(0.3);
      expect(share(a, GREEN), `seed ${seed}`).toBeLessThan(0.5);
      for (const c of [GREY, MAUVE, DARK, BROWN])
        expect(share(a, c), `seed ${seed} / color ${c}`).toBeGreaterThan(0.02);
    }
  }, 60_000);
});

testSamePictureMore(KEY);
