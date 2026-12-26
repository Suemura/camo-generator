// 砂色の塊の群れと縁取り (SS-Leto)。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "partizan";
const TARGET = [0.4, 0.13, 0.25, 0.22];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("partizan の面積比", () => {
  it("実測に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.09);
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

testSamePictureMore(KEY);
