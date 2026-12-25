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

  /** 緑だけを描く。タンの先端が緑の細い所に載ると、見た目の上で 2 つに分かれるため */
  const green = (size: number, seed: number, scale: number, edit = {}) => {
    const P = PRESETS[KEY] as (typeof PRESETS)[typeof KEY] & { layers: { color: number }[] };
    const layers = P.layers.filter((L) => L.color === GREEN).map((L) => ({ ...L, ...edit }));
    return genBranch(size, size, seed, scale, { ...P, layers }).index;
  };

  it("×1 では緑の帯が左右につながり、短い棒が残らない", () => {
    for (const seed of SEEDS) {
      const parts = components(green(384, seed, 1), 384, 384, GREEN);
      expect(Math.max(...parts.map((c) => c.cols)), `${seed}`).toBe(384);
      // 660 du の画面での面積。半幅 23・長さ 200 du の棒が約 1 万 du²
      for (const c of parts) expect(c.size * (660 / 384) ** 2).toBeGreaterThan(8000);
    }
  });

  it("帯の長さは図案の寸法で決まり、高いスケールでも画面を貫かず、輪に閉じない", () => {
    for (const seed of SEEDS) {
      const index = green(512, seed, 5);
      const parts = components(index, 512, 512, GREEN);
      expect(Math.max(...parts.map((c) => c.cols))).toBeLessThan(512 * 0.6);
      expect(parts.length).toBeGreaterThan(15);
      // 輪に閉じると、中の地が本体から切り離される
      const ground = components(index, 512, 512, 0);
      const all = ground.reduce((n, c) => n + c.size, 0);
      expect(Math.max(...ground.map((c) => c.size)) / all).toBeGreaterThan(0.98);
    }
  });

  it("分かれ目と途中に、細い所の 2 倍を超える溜まりができる", () => {
    // 緑の中で最も太い所の半幅 (du)
    const widest = (index: Uint8Array) => {
      const n = 384;
      let left = index.map((c) => +(c === GREEN));
      let steps = 0;
      while (left.some((v) => v > 0)) {
        const now = left;
        left = now.map((v, i) => {
          const x = i % n;
          const y = (i - x) / n;
          return v &&
            now[y * n + ((x + 1) % n)] &&
            now[y * n + ((x + n - 1) % n)] &&
            now[((y + 1) % n) * n + x] &&
            now[((y + n - 1) % n) * n + x]
            ? 1
            : 0;
        });
        steps++;
      }
      return (steps * 660) / n;
    };
    for (const seed of SEEDS) {
      const pooled = widest(green(384, seed, 1));
      expect(pooled).toBeGreaterThan(44);
      expect(pooled).toBeGreaterThan(widest(green(384, seed, 1, { pool: [18, 26, 0] })) * 1.2);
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

  it.each([
    [384, 216, 0.4],
    [384, 272, 0.4],
    [384, 128, 0.7],
    [216, 384, 0.4],
    [384, 384, 0.4],
  ])("%i×%i: 模様スケールを ×%s から動かすたびに絵が変わる", (w, h, from) => {
    let last = generate(KEY, w, h, 1234, from).index;
    for (let k = from + 0.1; k < 1.35; k += 0.1) {
      const next = generate(KEY, w, h, 1234, k).index;
      expect(share(next, (c) => c === GREEN)).toBeLessThan(0.3);
      expect(share(next, (c) => c === TAN)).toBeGreaterThan(0.06);
      let diff = 0;
      for (let i = 0; i < next.length; i++) diff += +(next[i] !== last[i]);
      expect(diff / next.length, `×${k.toFixed(1)}`).toBeGreaterThan(0.05);
      last = next;
    }
  });

  it("1 周する帯の節点が 2 つしかない細い画面でも生成できる", () => {
    for (const scale of [0.4, 0.5, 0.7])
      for (let seed = 1; seed <= 12; seed++) {
        const { index } = generate(KEY, 86, 256, seed, scale);
        expect(share(index, (c) => c === GREEN)).toBeGreaterThan(0.1);
      }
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
