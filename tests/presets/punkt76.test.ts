// 点で移り変わる色面 (genDots)。スナップショットが見ない性質を固定する:
//   - 点は互いに重ならない
//   - 境目に近い点ほど大きく、密に並ぶ
//   - 点は境目の両側へ散り、面の内部は無地のまま残る
import { describe, expect, it } from "vitest";
import { dotLayout, genDots, generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "punkt76";
const SEEDS = [1234, 777, 211025];
const W = 512;
const P = PRESETS[KEY] as Preset;
const torus = (d: number, n: number) => Math.min(Math.abs(d), n - Math.abs(d));

describe("punkt76 の点", () => {
  // 少数のシードでだけ起きる重なりを見逃さないよう、多めに見る
  it("どの点も重ならない (40 シード)", () => {
    for (const [scale, seeds] of [
      [1, 40],
      [2, 10],
      [10, 2],
    ])
      for (let seed = 1; seed <= seeds; seed++) {
        const { W: w, H: h, dots } = dotLayout(256, 256, seed, scale, P);
        dots.sort((a, b) => a.y - b.y);
        const reach = 2 * Math.max(...dots.map((o) => o.r));
        let min = Number.POSITIVE_INFINITY;
        dots.forEach((a, i) => {
          for (let j = 1; j < dots.length; j++) {
            const b = dots[(i + j) % dots.length];
            if ((b.y - a.y + h) % h > reach) break;
            min = Math.min(min, Math.hypot(torus(a.x - b.x, w), torus(a.y - b.y, h)) - a.r - b.r);
          }
        });
        expect(min, `seed ${seed} / scale ${scale}`).toBeGreaterThan(0);
      }
  }, 60_000);

  for (const seed of SEEDS) {
    it(`seed ${seed}: 境目に近いほど大きく、数も多い`, () => {
      const { dots } = dotLayout(W, W, seed, 1, P);
      const near = dots.filter((o) => o.t < 0.25);
      const far = dots.filter((o) => o.t > 0.75);
      const mean = (a: typeof dots) => a.reduce((s, o) => s + o.r, 0) / a.length;
      expect(near.length).toBeGreaterThan(far.length * 1.5);
      expect(mean(near)).toBeGreaterThan(mean(far) * 1.4);
    });

    it(`seed ${seed}: どの色の点も打たれ、面積比が目標に追従する`, () => {
      const { index } = generate(KEY, W, W, seed, 1);
      const area = P.area as number[];
      const { dots } = dotLayout(W, W, seed, 1, P);
      area.forEach((want, c) => {
        const got = index.reduce((n, v) => n + (v === c ? 1 : 0), 0) / index.length;
        expect(Math.abs(got - want), `色 ${c}`).toBeLessThan(0.05);
        expect(dots.filter((o) => o.c === c).length, `色 ${c} の点`).toBeGreaterThan(40);
      });
    });

    it(`seed ${seed}: 無地の面が残る`, () => {
      // 一辺 16px の升のうち、1 色だけのもの。点の間隔は 16px より狭いので、点が全面に散ると 0 に近づく
      const plainShare = (index: Uint8Array) => {
        let plain = 0;
        for (let gy = 0; gy < 32; gy++)
          for (let gx = 0; gx < 32; gx++) {
            const seen = new Set<number>();
            for (let y = 0; y < 16; y++)
              for (let x = 0; x < 16; x++) seen.add(index[(gy * 16 + y) * W + gx * 16 + x]);
            if (seen.size === 1) plain++;
          }
        return plain / 1024;
      };
      const share = plainShare(generate(KEY, W, W, seed, 1).index);
      expect(share).toBeGreaterThan(0.15);
      const wide = { ...P, band: [400, 400] };
      expect(plainShare(genDots(W, W, seed, 1, wide).index)).toBeLessThan(share / 2);
    });
  }

  it("横長でも、模様スケールを下げると絵が変わる", () => {
    // 短辺の下限に掛かると、それより小さいスケールがすべて同じ絵になる
    const at = (w: number, h: number, scale: number) => generate(KEY, w, h, 1234, scale).index;
    expect(at(384, 192, 0.7)).not.toEqual(at(384, 192, 1));
    expect(at(384, 192, 0.5)).not.toEqual(at(384, 192, 0.7));
    expect(at(256, 256, 0.4)).not.toEqual(at(256, 256, 0.5));
  });

  testSamePictureMore(KEY);
});
