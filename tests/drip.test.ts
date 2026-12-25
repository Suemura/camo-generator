// 滴る版 (genDrip、leibermuster45) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - 縦長・横長・極端なスケールでも 8 色が残り、黒の面積比が area に追従する
//   - 緑の縁は縦の歯にだけほつれる
//   - progress の有無で形が変わらない / プレビューと書き出しが同じ絵になる
import { describe, expect, it } from "vitest";
import { genDrip, generate, PRESETS, type Preset } from "../src/core/camo.js";
import { previewSize, referenceSize, shareSize } from "../src/lib/generate";
import { misplaced } from "./helpers/same-picture";

const KEY = "leibermuster45";
const SEEDS = [1234, 777, 211025];
const [GREEN, BOTH, BLACK] = [1, 3, 7];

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

describe("genDrip (leibermuster45)", () => {
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [256, 1024, 1],
    [1024, 256, 0.4],
    [1024, 128, 1],
  ]) {
    it(`${w}×${h} ×${scale}: 8 色が残り、黒が 0.26 ± 0.04`, () => {
      for (const seed of SEEDS) {
        const n = new Array(8).fill(0);
        for (const v of generate(KEY, w, h, seed, scale).index) n[v]++;
        expect(Math.min(...n)).toBeGreaterThan(0);
        expect(Math.abs(n[BLACK] / (w * h) - 0.26)).toBeLessThan(0.04);
      }
    });
  }

  it("歯は縦に伸び、左右の境界は増えるが上下の境界はほとんど増えない", () => {
    const P = PRESETS[KEY];
    // 黒と粒を外し、緑の版の輪郭だけを見る
    const bare = {
      ...P,
      black: { ...(P.black as object), area: 0 },
      beads: { ...(P.beads as object), p: 0 },
    };
    const plates = P.plates as { tooth: number[] }[];
    const flat = {
      ...bare,
      plates: plates.map((d) => ({ ...d, tooth: [d.tooth[0], 0, d.tooth[2]] })),
    };
    const edges = (p: Preset, step: number) => {
      const a = genDrip(512, 512, 1234, 1, p).index;
      const on = (i: number) => a[i] === GREEN || a[i] === BOTH;
      let n = 0;
      for (let i = 0; i < a.length - step; i++) if (on(i) !== on(i + step)) n++;
      return n;
    };
    expect(edges(bare, 1)).toBeGreaterThan(edges(flat, 1) * 1.3);
    expect(edges(bare, 512)).toBeLessThan(edges(flat, 512) * 1.1);
  });

  it("progress の有無で index が変わらず、進捗は単調増加で 1 に達する", () => {
    const seen: number[] = [];
    const a = generate(KEY, 512, 512, 777, 1).index;
    const b = generate(KEY, 512, 512, 777, 1, { progress: (f) => seen.push(f) }).index;
    expect(b).toEqual(a);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
  });

  // 768px / 192px のプレビューと、寸法の丸めで縦横比が僅かに違う書き出し
  for (const [pw, ph, w, h] of [
    [768, 768, 1024, 1024],
    [136, 192, 1240, 1754],
    [543, 768, 1240, 1754],
    [768, 512, 1500, 1000],
  ]) {
    it(`${w}×${h} の書き出しがプレビュー ${pw}×${ph} と同じ絵になる`, () => {
      for (const scale of [0.7, 1, 2]) {
        const a = generate(KEY, pw, ph, 1234, scale);
        const b = generate(KEY, w, h, 1234, scale);
        expect(mismatch(a, b)).toBeLessThan(0.05);
      }
    });
  }

  // 縮小時の丸めで、縦横比が元の寸法と違う区切りに入る共有画像。基準寸法を渡さないと別の絵になる
  for (const [w, h] of [
    [1121, 2217],
    [1156, 2239],
  ]) {
    it(`${w}×${h} の共有画像は、基準寸法を渡したときだけ書き出しと同じ絵になる`, () => {
      const s = shareSize(w, h);
      const opt = { ref: referenceSize(w, h) };
      const make = (size: { w: number; h: number }, o = {}) =>
        generate(KEY, size.w, size.h, 1234, 1, o);
      expect(mismatch(make(s, opt), make({ w, h }, opt))).toBeLessThan(0.08);
      expect(mismatch(make(s), make({ w, h }))).toBeGreaterThan(0.2);
    });
  }

  // 短辺の下限 64px が掛かる細長い寸法。図が粗く輪郭の画素が多いので、1px のずれは数えない
  for (const [w, h, edge] of [
    [4096, 256, 768],
    [256, 4096, 768],
    [2048, 512, 192],
  ]) {
    it(`${w}×${h} の長辺 ${edge}px のプレビューが書き出しと同じ絵になる`, () => {
      const p = previewSize(w, h, edge);
      const opt = { ref: referenceSize(w, h) };
      const a = generate(KEY, p.w, p.h, 1234, 1, opt);
      expect(misplaced(a, generate(KEY, w, h, 1234, 1, opt), 8)).toBeLessThan(0.02);
    });
  }
});
