// 無地の面と網点の面 (genGrowth の screen)。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "pencott_gz";
const TARGET = [0.24, 0.32, 0.32, 0.12];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("pencott_gz の面積比", () => {
  it("実測に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.06);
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

describe("pencott_gz の網点", () => {
  it("screen は面の種類ごとに決まった 2 色だけを、指定の割合で混ぜる", () => {
    const P = PRESETS[KEY] as Preset & { screen: number[][] };
    const { screen } = P;
    const mixed = generate(KEY, 512, 512, 777, 1).grid?.cellColor as Uint8Array;
    // 置き換えずに、面の種類そのものを読む
    P.screen = screen.map((_, i) => [i]);
    let types: Uint8Array;
    try {
      types = generate(KEY, 512, 512, 777, 1).grid?.cellColor as Uint8Array;
    } finally {
      P.screen = screen;
    }
    screen.forEach(([a, b, k], type) => {
      let all = 0;
      let second = 0;
      types.forEach((v, i) => {
        if (v !== type) return;
        expect(mixed[i] === a || mixed[i] === b).toBe(true);
        all++;
        second += +(mixed[i] === b);
      });
      expect(all, `種類 ${type}`).toBeGreaterThan(100);
      if (b != null) expect(Math.abs(second / all - k), `種類 ${type}`).toBeLessThan(0.06);
    });
  });
});

testSamePictureMore(KEY);
