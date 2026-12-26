// 境目に沿う明るい細線 (genGrowth の ridge)。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "rocmc17";
const TARGET = [0.38, 0.31, 0.195, 0.115];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("rocmc17 の面積比", () => {
  it("実測に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.07);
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

describe("rocmc17 の線", () => {
  const LINE = 3;

  // 線は 1 セルより細くならないので、行を縮尺どおりに詰めると高い倍率で線の色が画面を埋める
  it.each([0.7, 1, 2, 5, 10])("×%f: 線の色が消えも埋めもしない (6 シード)", (scale) => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = share(generate(KEY, 512, 512, seed, scale).index, LINE);
      expect(s, `seed ${seed}`).toBeGreaterThan(0.06);
      expect(s, `seed ${seed}`).toBeLessThan(0.25);
    }
  });

  it("線は横へ走る: 横に続くセルの長さが、縦の 2 倍以上ある", () => {
    for (const seed of [1234, 777, 211025]) {
      const g = generate(KEY, 512, 512, seed, 1).grid;
      if (!g) throw new Error("grid が無い");
      const { gw, gh, cellColor: c } = g;
      /** 線の色が続く区間の、長さで重み付けした平均 */
      const run = (lines: number, len: number, at: (l: number, k: number) => number) => {
        let sum = 0;
        let sq = 0;
        for (let l = 0; l < lines; l++)
          for (let k = 0, n = 0; k <= len; k++) {
            if (k < len && c[at(l, k)] === LINE) n++;
            else {
              sum += n;
              sq += n * n;
              n = 0;
            }
          }
        return sq / sum;
      };
      const across = run(gh, gw, (l, k) => l * gw + k);
      const down = run(gw, gh, (l, k) => k * gw + l);
      expect(across / down, `seed ${seed}`).toBeGreaterThan(2);
    }
  });
});

testSamePictureMore(KEY);
