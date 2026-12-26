// 筆跡と面の版 (genLayered の petal / swipe / spray / trap)。スナップショットが見ない性質を固定する:
//   - 面積比が実測に追従し、模様を細かくしても細い線や粒の太りで崩れない
//   - 版の重なりの帯は、オリーブと緑の面の縁だけに出る (藤色×オリーブは専用の色、藤色×緑は赤茶)
//   - 盾形の筆跡は、必ず上がほつれて下が尖る
//   - 塊の中の小判形 (葉脈と同じ仕組みで刷る) は、塊の内側に収まる
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "brush77ph";
const W = 512;
const N = W * W;
const P = PRESETS[KEY] as Preset;
type Mark = {
  color: number;
  cover: number;
  trap?: unknown;
  vein?: { color: number };
  draw: { oneway?: boolean; n: number }[];
};

const share = (a: Uint8Array) => {
  const c = new Array(P.colors.length).fill(0);
  for (const v of a) c[v] += 1 / a.length;
  return c;
};
/** marks を差し替えて生成し、元に戻す */
function withMarks(edit: (m: Mark) => Mark, seed: number): Uint8Array {
  const { marks } = P;
  P.marks = (marks as Mark[]).map(edit);
  try {
    return generate(KEY, W, W, seed, 1).index;
  } finally {
    P.marks = marks;
  }
}

describe("brush77ph の面と筆跡", () => {
  // 実測: カーキ 0.12 / 藤色 0.16 / オリーブ 0.28 / 緑 0.13 / 赤茶 0.14 / 黒に近い茶 0.17
  const MEASURED = [0.12, 0.16, 0.28, 0.13, 0.14, 0.17];
  for (const [scale, seeds] of [
    [1, 8],
    [2, 4],
    [5, 1],
  ] as const)
    it(`scale ${scale}: 面積比の平均が実測に追従する`, () => {
      const mean = new Array(P.colors.length).fill(0);
      for (let s = 1; s <= seeds; s++)
        share(generate(KEY, W, W, s * 137, scale).index).forEach((v, i) => {
          mean[i] += v / seeds;
        });
      MEASURED.forEach((v, i) => {
        expect(Math.abs(mean[i] - v), `color ${i}: ${mean[i]}`).toBeLessThan(0.05);
      });
    }, 30_000);

  it("重なりの帯は、もとのオリーブと緑の面の縁だけを塗り替える", () => {
    for (const seed of [1234, 777, 211025]) {
      const on = generate(KEY, W, W, seed, 1).index;
      const off = withMarks((m) => ({ ...m, trap: undefined }), seed);
      // [帯の色, 帯が無いときの色]: 藤色×オリーブと、藤色×緑
      for (const [color, panel] of [
        [6, 2],
        [4, 3],
      ]) {
        let band = 0;
        let wrong = 0;
        on.forEach((v, i) => {
          if (v !== color || off[i] === color) return;
          band++;
          if (off[i] !== panel) wrong++;
        });
        expect(band / N, `seed ${seed} / color ${color}`).toBeGreaterThan(0.0005);
        expect(band / N).toBeLessThan(0.03);
        expect(wrong / band).toBeLessThan(0.02);
      }
    }
  });

  it("盾形の筆跡は、上がほつれて下が尖る", () => {
    const { marks } = P;
    const shield = (marks as Mark[])
      .flatMap((m) => m.draw.map((d) => ({ ...m, cover: 0.06, draw: [{ ...d, n: 1 }] })))
      .filter((m) => m.draw[0].oneway);
    expect(shield).toHaveLength(1);
    P.marks = shield;
    try {
      for (let seed = 1; seed <= 20; seed++) {
        const a = generate(KEY, W, W, seed, 1).index;
        const on = (x: number, y: number) => a[((y + W) % W) * W + ((x + W) % W)] > 0;
        // 左右を塗りに挟まれ、dir の側へ 30px 先まで開いた溝の画素数。ほつれた側は指の間に溝ができ、尖った側にはできない
        const grooves = (dir: number) => {
          let n = 0;
          for (let y = 0; y < W; y++)
            for (let x = 0; x < W; x++) {
              if (on(x, y)) continue;
              let left = false;
              let right = false;
              let open = true;
              for (let d = 1; d <= 30; d++) {
                left ||= on(x - d, y);
                right ||= on(x + d, y);
                open &&= !on(x, y + dir * d);
              }
              if (left && right && open) n++;
            }
          return n;
        };
        expect(grooves(-1), `seed ${seed}`).toBeGreaterThan(2 * grooves(1));
      }
    } finally {
      P.marks = marks;
    }
  });

  it("低スケールでも、どの面の色も消えない (40 シード)", () => {
    for (let s = 1; s <= 40; s++) {
      const c = share(generate(KEY, 256, 256, s * 31, 0.4).index);
      for (let i = 0; i < 6; i++) expect(c[i], `seed ${s * 31} / color ${i}`).toBeGreaterThan(0.02);
    }
  }, 30_000);

  it("小判形と筆の抜けは、同じ版の塊の上にだけ刷られる", () => {
    for (const seed of [1234, 777, 211025]) {
      const on = generate(KEY, W, W, seed, 1).index;
      const off = withMarks((m) => ({ ...m, vein: undefined }), seed);
      let cut = 0;
      on.forEach((v, i) => {
        if (v === off[i]) return;
        cut++;
        // 抜け (地の色) は藤色・赤茶・黒に近い茶の上、小判形 (緑) は黒に近い茶の上
        expect(v === 0 ? [1, 4, 5] : [5]).toContain(off[i]);
        expect([0, 3]).toContain(v);
      });
      expect(cut / N).toBeGreaterThan(0.003);
    }
  });

  testSamePictureMore(KEY);
});
