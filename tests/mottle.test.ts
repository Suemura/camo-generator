// 小斑の競り合い (genMottle、NFP) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - 縦長・横長・極端なスケールでも 8 色が残り、面積比が mix の area に追従する
//   - 同じ図案の色替え (グリーン / ネイビー) は形が一致する
//   - 左右・上下がつながる / progress の有無で形が変わらない / プレビューと書き出しが同じ絵になる
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";
import { generateScaled, previewSize } from "../src/lib/generate";

const KEY = "nfp_green";
const SEEDS = [1234, 777, 211025];
const AREA = (PRESETS[KEY].mix as { area: number }[]).map((m) => m.area);

/** 縮小版 a を、書き出し b の同じ位置の画素と比べた不一致率 */
function mismatch(
  a: { w: number; h: number; index: Uint8Array },
  b: { w: number; h: number; index: Uint8Array },
): number {
  let diff = 0;
  for (let y = 0; y < a.h; y++) {
    const v = Math.floor(((y + 0.5) * b.h) / a.h) * b.w;
    for (let x = 0; x < a.w; x++) {
      if (a.index[y * a.w + x] !== b.index[v + Math.floor(((x + 0.5) * b.w) / a.w)]) diff++;
    }
  }
  return diff / a.index.length;
}

describe("genMottle (NFP)", () => {
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [256, 1024, 1],
    [1024, 256, 0.4],
    [1024, 64, 1],
  ]) {
    it(`${w}×${h} ×${scale}: 8 色の面積比が目標 ± 0.02`, () => {
      for (const seed of SEEDS) {
        const n = new Array(8).fill(0);
        for (const v of generate(KEY, w, h, seed, scale).index) n[v]++;
        n.forEach((c, k) => {
          expect(Math.abs(c / (w * h) - AREA[k])).toBeLessThan(0.02);
        });
      }
    });
  }

  it("グリーンとネイビーは同じ形になる", () => {
    const a = generate("nfp_green", 256, 256, 777, 1).index;
    expect(generate("nfp_navy", 256, 256, 777, 1).index).toEqual(a);
  });

  it("端をまたぐ境界の数が、内側の列・行と変わらない", () => {
    const S = 512;
    const { index: a } = generate(KEY, S, S, 1234, 1);
    const cols = (x0: number, x1: number) => {
      let n = 0;
      for (let y = 0; y < S; y++) if (a[y * S + x0] !== a[y * S + x1]) n++;
      return n;
    };
    const rows = (y0: number, y1: number) => {
      let n = 0;
      for (let x = 0; x < S; x++) if (a[y0 * S + x] !== a[y1 * S + x]) n++;
      return n;
    };
    const inner = (f: (p: number, q: number) => number) =>
      Math.max(...Array.from({ length: S - 1 }, (_, i) => f(i, i + 1)));
    expect(cols(S - 1, 0)).toBeLessThanOrEqual(inner(cols));
    expect(rows(S - 1, 0)).toBeLessThanOrEqual(inner(rows));
  });

  it("progress の有無で index が変わらず、進捗は単調増加で 1 に達する", () => {
    const seen: number[] = [];
    const a = generate(KEY, 512, 512, 777, 1).index;
    const b = generate(KEY, 512, 512, 777, 1, { progress: (f) => seen.push(f) }).index;
    expect(b).toEqual(a);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
  });

  // 別の絵になると不一致率は 0.85 前後になる。小斑が細かいので、同じ絵でも縁の画素ぶんは食い違う
  for (const [w, h] of [
    [1024, 1024],
    [1240, 1754],
    [1500, 1000],
    [1121, 2217],
    [2048, 256],
  ]) {
    it(`${w}×${h} の書き出しがプレビューと同じ絵になる`, async () => {
      for (const scale of [0.7, 1, 2]) {
        const req = { preset: KEY, w, h, seed: 1234, scale, tileable: true } as const;
        const small = await generateScaled(req, previewSize(w, h, 768));
        expect(mismatch(small, generate(KEY, w, h, 1234, scale))).toBeLessThan(0.2);
      }
    });
  }
});
