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

  // 距離を書く範囲が足りないと、塊から遠く離れた所にも粒が出る。最後に刷る淡いベージュだけを見る (ほかの色は、塊が上の色に隠れて粒だけが見えることがある)
  it("粒は、同じ色の塊から届く距離の中にだけ出る", () => {
    const w = 1024;
    // 縁の外 34 du + 太らせ 12 du + 輪郭の揺れ。1024px・×2 では 1 du = 0.5px
    const reach = 40;
    for (let seed = 1; seed <= 4; seed++) {
      const a = generate(KEY, w, w, seed, 2).index;
      {
        const c = 4;
        // 5×5 がすべて同じ色の画素を「塊」とみなし、そこからの市松距離を 2 方向の走査で求める
        const d = new Float32Array(w * w).fill(1e6);
        for (let y = 0; y < w; y++)
          for (let x = 0; x < w; x++) {
            let solid = true;
            for (let q = -2; q <= 2 && solid; q++)
              for (let p = -2; p <= 2 && solid; p++)
                solid = a[((y + q + w) % w) * w + ((x + p + w) % w)] === c;
            if (solid) d[y * w + x] = 0;
          }
        for (let round = 0; round < 2; round++) {
          for (let i = 0; i < w * w; i++) {
            const x = i % w;
            const y = (i / w) | 0;
            const up = ((y + w - 1) % w) * w;
            d[i] = Math.min(
              d[i],
              d[y * w + ((x + w - 1) % w)] + 1,
              d[up + x] + 1,
              d[up + ((x + w - 1) % w)] + 1,
              d[up + ((x + 1) % w)] + 1,
            );
          }
          for (let i = w * w - 1; i >= 0; i--) {
            const x = i % w;
            const y = (i / w) | 0;
            const dn = ((y + 1) % w) * w;
            d[i] = Math.min(
              d[i],
              d[y * w + ((x + 1) % w)] + 1,
              d[dn + x] + 1,
              d[dn + ((x + w - 1) % w)] + 1,
              d[dn + ((x + 1) % w)] + 1,
            );
          }
        }
        let far = 0;
        for (let i = 0; i < w * w; i++) far += +(a[i] === c && d[i] > reach);
        expect(far / (w * w), `seed ${seed} / color ${c}`).toBeLessThan(0.0001);
      }
    }
  }, 60_000);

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
