// 塊を囲む縁取り (genLayered の rims) と面積比。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "eichenlaub";
const W = 512;
const [BROWN, DARK, BLACK, GREEN] = [0, 1, 2, 3];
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
  it("緑は暗緑の輪に囲まれ、rims を外すと茶の地に直に接する", () => {
    const { marks } = P;
    for (const seed of [1234, 777, 211025]) {
      const a = generate(KEY, W, W, seed, 1).index;
      expect(touching(a, [BROWN]), `seed ${seed}`).toBeLessThan(0.2);
      P.marks = marks.map((M) => ({ ...M, rims: undefined }));
      try {
        const b = generate(KEY, W, W, seed, 1).index;
        expect(touching(b, [BROWN]), `seed ${seed} / rims なし`).toBeGreaterThan(0.35);
        expect(share(b, GREEN)).toBeCloseTo(share(a, GREEN), 1);
      } finally {
        P.marks = marks;
      }
    }
  });

  // 描く範囲が帯の最大幅より狭いと、帯が縦横の直線で切れ、塊の無い所にも斑が出る
  it("広い帯にしても、輪郭に縦横の長い直線が出ない (8 シード)", () => {
    const size = 1024;
    const { marks } = P;
    P.marks = marks.map((M) => (M.rims ? { ...M, rims: [{ color: DARK, w: 32, vary: 34 }] } : M));
    try {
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
              run = p !== q && (p === DARK || q === DARK) ? run + 1 : 0;
              longest = Math.max(longest, run);
            }
        expect(longest, `seed ${seed}`).toBeLessThan(50);
      }
    } finally {
      P.marks = marks;
    }
  }, 60_000);

  it("茶の地が最大で 4 割前後を占め、どの色も残る (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, W, W, seed, 1).index;
      expect(share(a, BROWN), `seed ${seed}`).toBeGreaterThan(0.34);
      expect(share(a, BROWN), `seed ${seed}`).toBeLessThan(0.52);
      for (const c of [DARK, BLACK, GREEN]) {
        expect(share(a, c), `seed ${seed} / color ${c}`).toBeGreaterThan(0.08);
        expect(share(a, c), `seed ${seed} / color ${c}`).toBeLessThan(share(a, BROWN));
      }
    }
  }, 60_000);
});

testSamePictureMore(KEY);
