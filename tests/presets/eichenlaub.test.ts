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

  // 描く範囲が帯の最大幅より狭いと、帯が縦横の直線で切れ、塊の無い所にも斑が出る
  it("帯の輪郭に、縦横の長い直線が出ない (8 シード)", () => {
    const size = 1024;
    for (let seed = 1; seed <= 8; seed++) {
      const a = generate(KEY, size, size, seed, 1).index;
      let longest = 0;
      for (const [along, across] of [
        [1, size],
        [size, 1],
      ])
        for (let line = 0; line < size - 1; line++)
          for (let i = 0, run = 0; i < size; i++) {
            const p = a[line * across + i * along];
            const q = a[(line + 1) * across + i * along];
            run = p !== q && (p === BROWN || q === BROWN || p === DARK || q === DARK) ? run + 1 : 0;
            longest = Math.max(longest, run);
          }
      expect(longest, `seed ${seed}`).toBeLessThan(50);
    }
  }, 60_000);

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
