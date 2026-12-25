// 破片図案 (genShards、M90 系) の構造不変条件。決定性スナップショットが見ない性質を固定する:
//   - 面積比が bands / fill の frac に追従する
//   - 横長・縦長・低スケールを含め、全画素がちょうど 1 回塗られる (メッシュに裏返りや重なりが無い)
//   - タイル境界で図形がつながる (メッシュが周期で閉じている)
//   - 帯の色 (bands) は緑の塊 (fill) より小さい連結成分に留まる (同色の帯を接触させない規則の回帰ガード)
//   - opt.baseMax を参照しない (ハードエッジが拡大で階段化しないことの前提)
import { describe, expect, it } from "vitest";
import { generate, PRESETS, rasterShards, shardMesh } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];
const W = 512;
type Part = { color: number; frac: number };
const P = PRESETS.m90;
const bands = P.bands as Part[];
const fill = P.fill as Part[];

/** トーラス上の 4 近傍連結成分のうち、色ごとの最大面積 */
function maxComponents(index: Uint8Array, nc: number): number[] {
  const seen = new Uint8Array(W * W);
  const max = new Array(nc).fill(0);
  for (let i = 0; i < W * W; i++) {
    if (seen[i]) continue;
    const c = index[i];
    const stack = [i];
    seen[i] = 1;
    let n = 0;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      n++;
      const x = p % W;
      const y = (p - x) / W;
      for (const q of [
        y * W + ((x + 1) % W),
        y * W + ((x + W - 1) % W),
        ((y + 1) % W) * W + x,
        ((y + W - 1) % W) * W + x,
      ]) {
        if (!seen[q] && index[q] === c) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    max[c] = Math.max(max[c], n);
  }
  return max;
}

describe("genShards (m90)", () => {
  it("bands と fill が全色を 1 回ずつ担当し、frac の合計が 1", () => {
    const parts = [...bands, ...fill];
    expect(parts.map((p) => p.color).sort()).toEqual(P.colors.map((_, i) => i));
    expect(parts.reduce((a, p) => a + p.frac, 0)).toBeCloseTo(1, 2);
  });

  for (const seed of SEEDS) {
    it(`seed ${seed}: 面積比が frac に ±0.05 で追従し、帯は緑の塊より小さい`, () => {
      const { index } = generate("m90", W, W, seed, 1.0);
      const cnt = new Array(P.colors.length).fill(0);
      for (const v of index) cnt[v]++;
      for (const p of [...bands, ...fill]) {
        expect(Math.abs(cnt[p.color] / index.length - p.frac)).toBeLessThan(0.05);
      }
      const max = maxComponents(index, P.colors.length);
      const band = Math.max(...bands.map((b) => max[b.color]));
      expect(band).toBeLessThan(Math.max(...fill.map((f) => max[f.color])));
      expect(band).toBeLessThan(W * W * 0.05);
    });

    it(`seed ${seed}: タイル境界の色の変化率が内部の最大を超えない`, () => {
      const { index } = generate("m90", W, W, seed, 1.0);
      // 隣り合う 2 列 / 2 行の色が違う割合。継ぎ目がずれると境界だけ跳ね上がる。
      // 水平・垂直に近い辺が乗る行と列でも上がるので、固定値ではなく内部の最大と比べる
      const col = (a: number, b: number) => {
        let n = 0;
        for (let y = 0; y < W; y++) if (index[y * W + a] !== index[y * W + b]) n++;
        return n / W;
      };
      const row = (a: number, b: number) => {
        let n = 0;
        for (let x = 0; x < W; x++) if (index[a * W + x] !== index[b * W + x]) n++;
        return n / W;
      };
      const inner = Array.from({ length: W - 1 }, (_, i) => i);
      const max = (f: (a: number, b: number) => number) =>
        Math.max(...inner.map((i) => f(i, i + 1)));
      expect(col(W - 1, 0)).toBeLessThanOrEqual(max(col));
      expect(row(W - 1, 0)).toBeLessThanOrEqual(max(row));
    });
  }

  it("opt.baseMax を渡しても出力が変わらない (常に実寸生成)", () => {
    const a = generate("m90", W, W, 1234, 1.0);
    const b = generate("m90", W, W, 1234, 1.0, { baseMax: 256 });
    expect(b.index).toEqual(a.index);
  });

  // 未塗布や二重塗りは index には残らない (後から塗った色で隠れる) ので、メッシュとラスタ化を直接見る。
  // 短辺に数段しか入らない横長・縦長・低スケールで、裏返った三角形が残る回帰を防ぐ
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 1.5],
    [512, 512, 0.2],
    [1024, 512, 0.4],
    [1536, 512, 0.7],
    [2048, 512, 0.4],
    [3072, 512, 0.5],
    [4096, 512, 0.7],
    [8192, 512, 1],
    [512, 3072, 1],
    [512, 8192, 0.4],
    [64, 2048, 0.1],
  ]) {
    it(`${w}×${h} ×${scale}: 全画素がちょうど 1 回塗られる`, () => {
      for (const seed of [...SEEDS, 1, 2, 42]) {
        const mesh = shardMesh(w, h, seed, scale, P);
        let sum = 0;
        let flipped = 0;
        for (let t = 0; t < mesh.nt; t++) {
          const a = mesh.triArea(3 * t, 3 * t + 1, 3 * t + 2);
          if (!(a > 0)) flipped++;
          sum += a;
        }
        const hits = new Uint8Array(w * h);
        rasterShards(mesh, w, h, (i) => {
          hits[i]++;
        });
        let empty = 0;
        let doubled = 0;
        for (const n of hits) {
          if (n === 0) empty++;
          else if (n > 1) doubled++;
        }
        expect({ seed, flipped, empty, doubled }).toEqual({
          seed,
          flipped: 0,
          empty: 0,
          doubled: 0,
        });
        expect(sum / (w * h)).toBeCloseTo(1, 9);
      }
    });
  }

  it("横長でも面積比が frac に ±0.08 で追従し、全色が index の範囲に収まる", () => {
    const { index } = generate("m90", 4096, 512, 1234, 0.7, { tileable: false });
    const cnt = new Array(P.colors.length).fill(0);
    for (const v of index) cnt[v]++;
    expect(cnt.reduce((a, b) => a + b, 0)).toBe(4096 * 512);
    for (const p of [...bands, ...fill]) {
      expect(Math.abs(cnt[p.color] / index.length - p.frac)).toBeLessThan(0.08);
    }
  });
});
