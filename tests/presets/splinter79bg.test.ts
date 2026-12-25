// 離れた塊 (genShards の islands) と波形の雨線 (waves)。スナップショットが見ない性質を固定する:
//   - 紫茶と暗緑の塊は互いに触れず、間に地色が残る
//   - 雨線は地色の上にだけ出て、塊の形を変えない。scale が大きくても地色を塗り潰さない
//   - 塊の面積比が目標に追従する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "splinter79bg";
const SEEDS = [1234, 777, 211025];
const W = 512;
const P = PRESETS[KEY] as Preset;

/** 雨線を描く前の塊だけの絵 */
function blobs(seed: number, scale: number): Uint8Array {
  const { waves } = P;
  P.waves = undefined;
  try {
    return generate(KEY, W, W, seed, scale).index;
  } finally {
    P.waves = waves;
  }
}
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + (v === c ? 1 : 0), 0) / a.length;

describe("splinter79bg の離れた塊と波形の雨線", () => {
  // 頂点を動かす向きが悪いと、約 2 割のシードでだけ隣の塊に重なる。少数のシードでは見逃すので多めに見る
  it("色の違う塊が触れない (60 シード)", () => {
    for (const scale of [0.7, 1, 2])
      for (let seed = 1; seed <= 60; seed++) {
        const a = blobs(seed, scale);
        let touch = 0;
        for (let y = 0; y < W; y++)
          for (let x = 0; x < W; x++) {
            const c = a[y * W + x];
            if (!c) continue;
            const right = a[y * W + ((x + 1) % W)];
            const below = a[((y + 1) % W) * W + x];
            if ((right && right !== c) || (below && below !== c)) touch++;
          }
        expect(touch, `seed ${seed} / scale ${scale}`).toBe(0);
      }
  }, 30_000);

  for (const seed of SEEDS) {
    it(`seed ${seed}: 塊の面積比が実測 (紫茶 0.29 / 暗緑 0.20) に追従する`, () => {
      const a = blobs(seed, 1);
      expect(Math.abs(share(a, 1) - 0.29)).toBeLessThan(0.06);
      expect(Math.abs(share(a, 2) - 0.2)).toBeLessThan(0.06);
    });

    it(`seed ${seed}: 雨線は地色だけを塗り、地色を塗り潰さない`, () => {
      for (const scale of [0.7, 1, 2, 10]) {
        const a = blobs(seed, scale);
        const b = generate(KEY, W, W, seed, scale).index;
        let rain = 0;
        let wrong = 0;
        b.forEach((v, i) => {
          if (v === a[i]) return;
          if (a[i] === 0 && v === 2) rain++;
          else wrong++;
        });
        expect(wrong).toBe(0);
        const cover = rain / (share(a, 0) * a.length);
        expect(cover, `scale ${scale}`).toBeGreaterThan(0.08);
        expect(cover, `scale ${scale}`).toBeLessThan(0.25);
      }
    });
  }

  testSamePictureMore(KEY);
});
