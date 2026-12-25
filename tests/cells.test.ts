// 鱗図案 (genCells、wz.89 Puma 系) の構造不変条件。決定性スナップショットが見ない性質を固定する:
//   - 進捗コールバックの有無で結果が変わらない (アプリは常に渡し、render.mjs は渡さない)
//   - プレビューと書き出しの配置が揃う (縦横比の丸めの境目をまたぐ一部のサイズは対象外)
//   - 高スケールの小さい画像でも線が途切れず、鱗どうしがつながらない
//   - 低スケール・縦長・横長でも密度の場が一定値に潰れず、大小の鱗が両方出る
//   - 面積比と鱗の大小の比が実物の範囲にある
import { describe, expect, it } from "vitest";
import { cellSites, generate, PRESETS } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];
const P = PRESETS.puma89;

/** トーラス上の 4 近傍連結成分のうち暗色の面積 (昇順、画素) */
function darkAreas(index: Uint8Array, w: number, h: number): number[] {
  const seen = new Uint8Array(w * h);
  const areas: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || index[i] !== 0) continue;
    const stack = [i];
    seen[i] = 1;
    let n = 0;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      n++;
      const x = p % w;
      const y = (p - x) / w;
      for (const q of [
        y * w + ((x + 1) % w),
        y * w + ((x + w - 1) % w),
        ((y + 1) % h) * w + x,
        ((y + h - 1) % h) * w + x,
      ]) {
        if (!seen[q] && index[q] === 0) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    areas.push(n);
  }
  return areas.sort((a, b) => a - b);
}
const at = (a: number[], q: number) => a[Math.floor(q * a.length)];

describe("genCells (puma89)", () => {
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 1024, 0.4],
    [1024, 512, 2.5],
  ]) {
    it(`${w}×${h} ×${scale}: progress の有無で index が変わらず、進捗は単調増加で 1 に達する`, () => {
      for (const seed of SEEDS) {
        const seen: number[] = [];
        const a = generate("puma89", w, h, seed, scale);
        const b = generate("puma89", w, h, seed, scale, { progress: (f) => seen.push(f) });
        expect(b.index).toEqual(a.index);
        for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
        expect(seen.at(-1)).toBe(1);
      }
    });
  }

  it("opt.baseMax と opt.tileable を渡しても出力が変わらない (常に実寸・トーラス生成)", () => {
    const a = generate("puma89", 512, 512, 1234, 1);
    const b = generate("puma89", 512, 512, 1234, 1, { baseMax: 256, tileable: false });
    expect(b.index).toEqual(a.index);
  });

  // プレビューは縦横比が丸めで僅かにずれる (768×1086 と 1024×1448)。点の採否が変わると別の絵になる
  for (const [pw, ph, w, h, scale, limit] of [
    [768, 768, 1024, 1024, 1, 0.015],
    [768, 1086, 1024, 1448, 1, 0.015],
    [768, 432, 1920, 1080, 1, 0.015],
    [768, 768, 1024, 1024, 4, 0.05],
    [660, 768, 1024, 1192, 1, 0.015],
    [641, 768, 1024, 1226, 1, 0.015],
  ]) {
    it(`${pw}×${ph} と ${w}×${h} ×${scale} が同じ絵になる (違いは輪郭の画素だけ)`, () => {
      for (const seed of SEEDS) {
        const a = generate("puma89", pw, ph, seed, scale).index;
        const b = generate("puma89", w, h, seed, scale).index;
        let diff = 0;
        for (let y = 0; y < ph; y++) {
          const row = Math.floor(((y + 0.5) / ph) * h) * w;
          for (let x = 0; x < pw; x++) {
            if (a[y * pw + x] !== b[row + Math.floor(((x + 0.5) / pw) * w)]) diff++;
          }
        }
        expect(diff / (pw * ph)).toBeLessThan(limit);
      }
    });
  }

  for (const [w, h, scale] of [
    [512, 512, 0.4],
    [512, 512, 10],
    [1024, 512, 0.4],
    [2048, 512, 0.4],
    [2048, 512, 1],
    [512, 2048, 0.4],
    [512, 4096, 1],
  ]) {
    it(`${w}×${h} ×${scale}: 密度の場が両軸で潰れない`, () => {
      for (const seed of [...SEEDS, 1, 2, 42]) {
        const { W, H, size, sites } = cellSites(w, h, seed, scale, P);
        const N = 48;
        const v = Array.from({ length: N * N }, (_, i) =>
          size((((i % N) + 0.5) / N) * W, ((Math.floor(i / N) + 0.5) / N) * H),
        );
        const sorted = [...v].sort((a, b) => a - b);
        expect(at(sorted, 0.1)).toBeLessThan(0.1);
        expect(at(sorted, 0.95)).toBeGreaterThan(0.8);
        // 軸ごとの変化量。片方の格子数が 1 に落ちると、その向きの変化が 0 になる
        let dx = 0;
        let dy = 0;
        for (let j = 0; j < N; j++) {
          for (let i = 0; i < N; i++) {
            const c = v[j * N + i];
            dx = Math.max(dx, Math.abs(c - v[j * N + ((i + N / 3) % N)]));
            dy = Math.max(dy, Math.abs(c - v[((j + N / 3) % N) * N + i]));
          }
        }
        expect(dx).toBeGreaterThan(0.5);
        expect(dy).toBeGreaterThan(0.5);
        const r = sites.map((s) => s.r).sort((a, b) => a - b);
        expect((r.at(-1) as number) / r[0]).toBeGreaterThan(1.8);
      }
    });
  }

  it("512×512 ×10 でも線が途切れず、鱗の枚数が高解像度とほぼ同じになる", () => {
    for (const seed of SEEDS) {
      const lo = darkAreas(generate("puma89", 512, 512, seed, 10).index, 512, 512);
      const hi = darkAreas(generate("puma89", 2048, 2048, seed, 10).index, 2048, 2048);
      expect(lo.length / hi.length).toBeGreaterThan(0.9);
      expect((lo.at(-1) as number) / 512 ** 2).toBeLessThan(0.01);
    }
  });

  for (const seed of SEEDS) {
    it(`seed ${seed}: 暗色の面積比と鱗の大小の比が実物 (0.64 / 12 倍) の近くに収まる`, () => {
      const { index } = generate("puma89", 1024, 1024, seed, 1);
      const areas = darkAreas(index, 1024, 1024);
      const dark = areas.reduce((a, b) => a + b, 0) / index.length;
      expect(dark).toBeGreaterThan(0.58);
      expect(dark).toBeLessThan(0.7);
      const ratio = at(areas, 0.9) / at(areas, 0.1);
      expect(ratio).toBeGreaterThan(6);
      expect(ratio).toBeLessThan(18);
    });
  }
});
