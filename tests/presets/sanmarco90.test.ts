// スプレーのように散る縁 (genLayered の spray)。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "sanmarco90";
const TARGET = [0.41, 0.24, 0.19, 0.085, 0.075];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("sanmarco90 の面積比", () => {
  it("実測に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.08);
      });
    }
  }, 60_000);

  it.each([0.5, 1, 2, 5])(
    "×%f でも色が欠けない (12 シード)",
    (scale) => {
      for (let seed = 1; seed <= 12; seed++) {
        const a = generate(KEY, 384, 384, seed, scale).index;
        TARGET.forEach((_, c) => {
          expect(share(a, c), `seed ${seed} / color ${c}`).toBeGreaterThan(0);
        });
      }
    },
    60_000,
  );
});

describe("sanmarco90 の粒", () => {
  /** 上下左右が全て別の色の画素の割合 */
  const specks = (a: Uint8Array, w: number) => {
    let n = 0;
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const c = a[y * w + x];
        n += +(
          a[y * w + ((x + 1) % w)] !== c &&
          a[y * w + ((x + w - 1) % w)] !== c &&
          a[((y + 1) % w) * w + x] !== c &&
          a[((y + w - 1) % w) * w + x] !== c
        );
      }
    return n / a.length;
  };

  it("spray が粒を散らし、面積比はほとんど変えない", () => {
    const P = PRESETS[KEY] as Preset & { marks: { spray?: number[] }[] };
    const { marks } = P;
    for (const seed of [1234, 777, 211025]) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      P.marks = marks.map((M) => ({ ...M, spray: undefined }));
      let b: Uint8Array;
      try {
        b = generate(KEY, 512, 512, seed, 1).index;
      } finally {
        P.marks = marks;
      }
      expect(specks(a, 512), `seed ${seed}`).toBeGreaterThan(0.002);
      expect(specks(b, 512), `seed ${seed} / spray なし`).toBeLessThan(0.0005);
      TARGET.forEach((_, c) => {
        expect(Math.abs(share(a, c) - share(b, c)), `seed ${seed} / color ${c}`).toBeLessThan(0.04);
      });
    }
  });
});

testSamePictureMore(KEY);
