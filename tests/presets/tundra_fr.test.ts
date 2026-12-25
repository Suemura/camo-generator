// 枝分かれする帯 (genBranch) の不変条件。決定性スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { genBranch, generate, PRESETS } from "../../src/core/camo.js";
import { misplaced, testSamePictureMore } from "../helpers/same-picture";

const SEEDS = [1234, 777, 211025];
const KEY = "tundra_fr";
const GREEN = 2;
const TAN = 3;

const share = (index: Uint8Array, match: (c: number) => boolean) =>
  index.reduce((n, c) => n + +match(c), 0) / index.length;

/** 周期的な 4 近傍連結成分ごとの、触れた列の数と画素数 */
function components(index: Uint8Array, w: number, h: number, color: number) {
  const seen = new Uint8Array(w * h);
  const out: { cols: number; size: number }[] = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || index[s] !== color) continue;
    const cols = new Set<number>();
    const stack = [s];
    seen[s] = 1;
    let size = 0;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      const x = p % w;
      const y = (p - x) / w;
      cols.add(x);
      size++;
      for (const q of [
        y * w + ((x + 1) % w),
        y * w + ((x + w - 1) % w),
        ((y + 1) % h) * w + x,
        ((y + h - 1) % h) * w + x,
      ]) {
        if (!seen[q] && index[q] === color) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    out.push({ cols: cols.size, size });
  }
  return out;
}

describe("Tundra (genBranch)", () => {
  it.each([0.7, 1, 2, 5])("×%s: 緑は 2 割、タンは 1 割強で、白地が 6 割以上残る", (scale) => {
    for (const seed of SEEDS) {
      const { index } = generate(KEY, 384, 384, seed, scale);
      expect(Math.abs(share(index, (c) => c === GREEN) - 0.2)).toBeLessThan(0.03);
      expect(Math.abs(share(index, (c) => c === TAN) - 0.12)).toBeLessThan(0.03);
      expect(share(index, (c) => c < GREEN)).toBeGreaterThan(0.6);
    }
  });

  it("緑の帯が左右を貫き、小さな島に分かれない", () => {
    const P = PRESETS[KEY] as (typeof PRESETS)[typeof KEY] & { layers: { color: number }[] };
    for (const seed of SEEDS) {
      for (const scale of [1, 2]) {
        // 緑だけを描く。タンの先端が緑の細い所に載ると、見た目の上で 2 つに分かれるため
        const layers = P.layers.filter((L) => L.color === GREEN);
        const { index } = genBranch(384, 384, seed, scale, { ...P, layers });
        const parts = components(index, 384, 384, GREEN);
        const all = parts.reduce((n, c) => n + c.size, 0);
        const big = parts.reduce((a, b) => (a.size > b.size ? a : b));
        expect(big.cols, `${seed} ×${scale}`).toBe(384);
        if (scale === 1) expect(big.size / all).toBeGreaterThan(0.95);
      }
    }
  });

  it.each([
    [128, 1536, 1],
    [1536, 128, 1],
    [256, 256, 0.2],
    [256, 256, 10],
  ])("%i×%i ×%s でも 4 色が残り、白地が帯で埋まらない", (w, h, scale) => {
    const { index } = generate(KEY, w, h, 777, scale);
    expect(new Set(index).size).toBe(4);
    expect(share(index, (c) => c < GREEN)).toBeGreaterThan(0.55);
  });

  it("寸法の丸めで縦横比がわずかに違う書き出しも、同じ絵になる", () => {
    for (const [pw, ph, w, h] of [
      [272, 384, 1240, 1754],
      [297, 384, 1275, 1650],
    ]) {
      const a = generate(KEY, pw, ph, 1234, 1);
      const b = generate(KEY, w, h, 1234, 1);
      expect(misplaced(a, b, 4)).toBeLessThan(0.02);
    }
  });

  it("progress の有無で絵が変わらず、進捗は単調増加で 1 に達する", () => {
    const seen: number[] = [];
    const a = generate(KEY, 256, 256, 777, 1).index;
    const b = generate(KEY, 256, 256, 777, 1, { progress: (f) => seen.push(f) }).index;
    expect(b).toEqual(a);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
  });

  testSamePictureMore(KEY);
});
