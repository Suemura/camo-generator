// 敷き詰めた破片と、粒で移り変わる色 (genShards の fade)。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "woodlatpat20";
const TARGET = [0.27, 0.25, 0.19, 0.15, 0.14];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("woodlatpat20 の面積比", () => {
  it("実測に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.05);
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

describe("woodlatpat20 の粒", () => {
  it("fade は緑の破片の中だけを塗り替え、ほかの破片の形を変えない", () => {
    const P = PRESETS[KEY] as Preset & { fade?: unknown };
    const { fade } = P;
    for (const seed of [1234, 777, 211025]) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      P.fade = undefined;
      let b: Uint8Array;
      try {
        b = generate(KEY, 512, 512, seed, 1).index;
      } finally {
        P.fade = fade;
      }
      let changed = 0;
      let odd = 0;
      a.forEach((v, i) => {
        if (v === b[i]) return;
        changed++;
        odd += +(b[i] !== 1 || v !== 4);
      });
      expect(odd, `seed ${seed}`).toBe(0);
      expect(changed / a.length, `seed ${seed}`).toBeGreaterThan(0.01);
      expect(changed / a.length, `seed ${seed}`).toBeLessThan(0.08);
    }
  });
});

testSamePictureMore(KEY);
