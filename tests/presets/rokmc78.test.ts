// 亀甲の大きな面と黒い帯 (genCells の bands)。スナップショットが見ない性質を固定する:
//   - 面と帯は互いに触れず、間に地色の線が残る
//   - 帯は面を細かく刻まず、網のようにつながらない
//   - 面積比が実測に追従する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "rokmc78";
const W = 256;
const BLACK = 3;
const at = (x: number, y: number) => ((y + W) % W) * W + ((x + W) % W);
const draw = (seed: number, scale: number) => generate(KEY, W, W, seed, scale).index;

/** 色 c の連結成分の画素数 (トーラス上) */
function pieces(a: Uint8Array, c: number): number[] {
  const seen = new Uint8Array(a.length);
  const out: number[] = [];
  a.forEach((v, i) => {
    if (v !== c || seen[i]) return;
    const q = [i];
    seen[i] = 1;
    for (const p of q) {
      const x = p % W;
      const y = Math.floor(p / W);
      for (const r of [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)])
        if (!seen[r] && a[r] === c) {
          seen[r] = 1;
          q.push(r);
        }
    }
    out.push(q.length);
  });
  return out;
}

describe("rokmc78 の大きな面と黒い帯", () => {
  // 線が 1 画素まで細る所や帯の端の重なりは、少数のシードでは出ない
  it("色の違う面と帯が触れず、間に地色の線が残る (100 シード)", () => {
    for (const scale of [0.4, 1, 3])
      for (let seed = 1; seed <= 100; seed++) {
        const a = draw(seed, scale);
        let touch = 0;
        for (let y = 0; y < W; y++)
          for (let x = 0; x < W; x++) {
            const c = a[at(x, y)];
            if (!c) continue;
            for (const o of [a[at(x + 1, y)], a[at(x, y + 1)]]) if (o && o !== c) touch++;
          }
        expect(touch, `seed ${seed} / scale ${scale}`).toBe(0);
      }
  }, 60_000);

  it("黒い帯は離れた数本に分かれ、線の切れ端のような小片を残さない (100 シード)", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const a = draw(seed, 1);
      const bands = pieces(a, BLACK);
      const total = bands.reduce((n, v) => n + v, 0);
      expect(bands.length, `seed ${seed}`).toBeGreaterThanOrEqual(4);
      expect(Math.max(...bands) / total, `seed ${seed}`).toBeLessThan(0.5);
      for (const c of [1, 2, BLACK])
        expect(Math.min(...pieces(a, c)), `seed ${seed}`).toBeGreaterThanOrEqual(15);
    }
  }, 30_000);

  it("面積比の平均が実測の範囲に入り、どのシードでも 1 色に偏らない", () => {
    const sum = [0, 0, 0, 0];
    const n = 40;
    for (let seed = 1; seed <= n; seed++) {
      const share = [0, 0, 0, 0];
      for (const v of draw(seed, 1)) share[v] += 1 / (W * W);
      share.forEach((v, c) => {
        sum[c] += v / n;
        expect(v, `seed ${seed} / 色 ${c}`).toBeGreaterThan(0.1);
        expect(v, `seed ${seed} / 色 ${c}`).toBeLessThan(0.4);
      });
    }
    // 実測 (布 2 種の平均): カーキ 0.24 / 茶 0.25 / 灰緑 0.35 / 黒 0.155
    [0.24, 0.25, 0.35, 0.155].forEach((v, c) => {
      expect(Math.abs(sum[c] - v), `色 ${c}`).toBeLessThan(0.06);
    });
  });

  it("極端に細長い用紙でも、線が面を埋めない", () => {
    const { index } = generate(KEY, 128, 1024, 1234, 3);
    expect(index.reduce((n, v) => n + (v ? 1 : 0), 0) / index.length).toBeGreaterThan(0.35);
  });

  testSamePictureMore(KEY);
});
