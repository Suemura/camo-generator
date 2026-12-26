// 葉のように切れ込む縁 (genLayered の frill の len)。スナップショットが見ない性質を固定する:
//   - 歯が縁を長くし、カーキは茶より切れ込みが浅い
//   - 茶とカーキの塊の間には、ほとんどの所で下の緑が残る
//   - 面積比が実測に追従し、どの倍率でも色が欠けない
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "leaf70hu";
const SEEDS = [1234, 777, 211025];
const W = 512;
const [BLUE, BROWN, KHAKI] = [1, 2, 3];
type Frill = { len?: number[] };
type Layer = { frill: Frill[] };
const P = PRESETS[KEY] as Preset & { marks: Layer[] };

const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

/** 隣り合う画素の組のうち、match を満たす境目の数 */
function edges(a: Uint8Array, match: (p: number, q: number) => boolean) {
  let n = 0;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const c = a[y * W + x];
      const right = a[y * W + ((x + 1) % W)];
      const below = a[((y + 1) % W) * W + x];
      n += +(match(c, right) || match(right, c)) + +(match(c, below) || match(below, c));
    }
  return n;
}
/** 色 c の輪郭の長さを、同じ面積の円の輪郭との比に近い値にしたもの */
const ragged = (a: Uint8Array, c: number) =>
  edges(a, (p, q) => p === c && q !== c) / Math.sqrt(share(a, c) * a.length);

/** 歯を外して生成する */
function smooth(seed: number) {
  const { marks } = P;
  P.marks = marks.map((M) => ({ ...M, frill: M.frill.filter((F) => !F.len) }));
  try {
    return generate(KEY, W, W, seed, 1).index;
  } finally {
    P.marks = marks;
  }
}

describe("leaf70hu の葉のような縁", () => {
  it.each(SEEDS)("seed %i: 歯が縁を長くし、伸びはカーキが最も小さい", (seed) => {
    const a = generate(KEY, W, W, seed, 1).index;
    const b = smooth(seed);
    const gain = (c: number) => ragged(a, c) / ragged(b, c);
    expect(gain(BLUE)).toBeGreaterThan(1.12);
    expect(gain(BROWN)).toBeGreaterThan(1.3);
    expect(gain(KHAKI)).toBeGreaterThan(1.05);
    expect(gain(KHAKI)).toBeLessThan(gain(BROWN) * 0.9);
  });

  it("面積比が実測 (緑 0.31 / 青緑 0.34 / 茶 0.16 / カーキ 0.19) に追従する (20 シード)", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const a = generate(KEY, W, W, seed, 1).index;
      [0.31, 0.34, 0.16, 0.19].forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.08);
      });
    }
  }, 60_000);

  // apart を外すと 0.05 前後まで増える
  it("カーキの輪郭のうち茶に接するのは 3% 未満 (20 シードの合計)", () => {
    let touch = 0;
    let rim = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const a = generate(KEY, W, W, seed, 1).index;
      touch += edges(a, (p, q) => p === BROWN && q === KHAKI);
      rim += edges(a, (p, q) => p === KHAKI && q !== KHAKI);
    }
    expect(touch / rim).toBeLessThan(0.03);
  }, 60_000);

  it("低スケールや細長い画像でも 4 色が揃う", () => {
    for (let seed = 1; seed <= 25; seed++)
      for (const [w, h, scale] of [
        [256, 256, 0.3],
        [512, 128, 1],
      ])
        expect(new Set(generate(KEY, w, h, seed, scale).index).size, `seed ${seed}`).toBe(4);
  }, 60_000);

  testSamePictureMore(KEY);
});
