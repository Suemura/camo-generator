// 重なる葉片 (genFlakes) の不変条件。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "atacs_au";
const P = PRESETS[KEY] as Preset & {
  steps: number[];
  tint: { color: number; area: number };
};
const TARGET = [...P.steps.slice(0, P.tint.color), P.tint.area, ...P.steps.slice(P.tint.color)];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("genFlakes (A-TACS AU)", () => {
  it("面積比が steps と tint の指定に追従する (12 シード)", () => {
    expect(TARGET.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.05);
      });
    }
  });

  it.each([0.5, 1, 3, 10])("×%f でも全色が残る", (scale) => {
    for (let seed = 1; seed <= 6; seed++)
      expect(new Set(generate(KEY, 384, 384, seed, scale).index).size, `seed ${seed}`).toBe(
        P.colors.length,
      );
  });

  it("端の画素が反対側へつながる (継ぎ目の境目の数が、内側の列と同じくらい)", () => {
    const w = 512;
    const a = generate(KEY, w, w, 777, 1).index;
    const cut = (x: number) => {
      let n = 0;
      for (let y = 0; y < w; y++) n += +(a[y * w + x] !== a[y * w + ((x + 1) % w)]);
      return n;
    };
    const inner = Array.from({ length: w - 1 }, (_, x) => cut(x)).sort((p, q) => p - q);
    expect(cut(w - 1)).toBeLessThan(inner[Math.floor(w * 0.95)] * 1.3);
  });

  it("progress は単調増加で最後に 1", () => {
    const seen: number[] = [];
    generate(KEY, 256, 256, 5, 1, { progress: (f) => seen.push(f) });
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    expect(seen.at(-1)).toBe(1);
  });
});

testSamePictureMore(KEY);
