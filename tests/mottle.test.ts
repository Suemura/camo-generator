// 小斑の競り合い (genMottle、NFP) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - 縦長・横長・極端なスケールでも 8 色が残り、面積比が mix の area に追従する
//   - 同じ図案の色替え (グリーン / ネイビー) は形が一致する
//   - 左右・上下がつながる / progress の有無で形が変わらない
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";

const KEY = "nfp_green";
const SEEDS = [1234, 777, 211025];
const AREA = (PRESETS[KEY].mix as { area: number }[]).map((m) => m.area);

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
});

describe("xingkong21 (正方形の小斑)", () => {
  const K = "xingkong21";
  const P = PRESETS[K];
  const BEIGE = 4;
  const TARGET = (P.mix as { area: number }[]).map((m) => m.area);
  const grid = (seed: number, scale = 1, w = 512, h = 512) => {
    const g = generate(K, w, h, seed, scale).grid;
    if (!g) throw new Error("grid が無い");
    return g;
  };

  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [256, 1024, 1],
    [1024, 256, 0.4],
  ]) {
    it(`${w}×${h} ×${scale}: 5 色の面積比が目標 ± 0.02`, () => {
      for (const seed of SEEDS) {
        const n = new Array(5).fill(0);
        for (const v of generate(K, w, h, seed, scale).index) n[v]++;
        n.forEach((c, k) => {
          expect(Math.abs(c / (w * h) - TARGET[k]), `seed ${seed} color ${k}`).toBeLessThan(0.02);
        });
      }
    });
  }

  it("index は grid の拡大と一致する (PNG と SVG が同じ絵になる)", () => {
    const [w, h] = [700, 420];
    const { index, grid: g } = generate(K, w, h, 777, 1);
    if (!g) throw new Error("grid が無い");
    expect(g.cellColor.length).toBe(g.gw * g.gh);
    let diff = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const cx = Math.floor(((x + 0.5) * g.gw) / w);
        const cy = Math.floor(((y + 0.5) * g.gh) / h);
        if (index[y * w + x] !== g.cellColor[cy * g.gw + cx]) diff++;
      }
    expect(diff).toBe(0);
  });

  it("ベージュの飛沫は 1 個の正方形まで残り、ほかの 4 色は塊にまとまる", () => {
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: c } = grid(seed);
      const alone = new Array(5).fill(0);
      const all = new Array(5).fill(0);
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          const v = c[y * gw + x];
          all[v]++;
          // 飛沫に切り離された塊の切れ端は数えない: ベージュ以外は「隣が全部ほかの塊の色」だけを孤立とみなす
          const nb = [
            c[y * gw + ((x + 1) % gw)],
            c[y * gw + ((x + gw - 1) % gw)],
            c[((y + 1) % gh) * gw + x],
            c[((y + gh - 1) % gh) * gw + x],
          ];
          if (nb.every((q) => q !== v && (v === BEIGE || q !== BEIGE))) alone[v]++;
        }
      expect(alone[BEIGE] / all[BEIGE], `seed ${seed}`).toBeGreaterThan(0.05);
      for (let v = 0; v < BEIGE; v++)
        expect(alone[v] / all[v], `seed ${seed} color ${v}`).toBeLessThan(0.01);
    }
  });

  it("飛沫の濃さは場所で変わる: ほとんど無い所と、濃い所の両方がある", () => {
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: c } = grid(seed);
      const B = 8;
      let clear = 0;
      let dense = 0;
      let n = 0;
      for (let y = 0; y + B <= gh; y += B)
        for (let x = 0; x + B <= gw; x += B) {
          let b = 0;
          for (let j = 0; j < B; j++)
            for (let i = 0; i < B; i++) if (c[(y + j) * gw + x + i] === BEIGE) b++;
          n++;
          if (b / (B * B) < 0.08) clear++;
          if (b / (B * B) > 0.5) dense++;
        }
      expect(clear / n, `seed ${seed}`).toBeGreaterThan(0.2);
      expect(dense / n, `seed ${seed}`).toBeGreaterThan(0.05);
    }
  });

  it("塊は横長になる (stretch)", () => {
    // 縦の境界の数 ÷ 横の境界の数。飛沫は除く。横長なら縦の境界が少ない
    let v = 0;
    let h = 0;
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: c } = grid(seed);
      const edge = (a: number, b: number) => a !== b && a !== BEIGE && b !== BEIGE;
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          const a = c[y * gw + x];
          if (edge(a, c[y * gw + ((x + 1) % gw)])) v++;
          if (edge(a, c[((y + 1) % gh) * gw + x])) h++;
        }
    }
    expect(v / h).toBeLessThan(0.85);
  });

  it("progress の有無で index が変わらない", () => {
    for (const size of [512, 768])
      for (const seed of SEEDS)
        expect(generate(K, size, size, seed, 1, { progress: () => {} }).index).toEqual(
          generate(K, size, size, seed, 1).index,
        );
  });

  it("mottle で pixel と stretch を使うのは xingkong21 だけ", () => {
    for (const [k, p] of Object.entries(PRESETS)) {
      if (p.kind !== "mottle") continue;
      expect(!!p.pixel, k).toBe(k === K);
      expect(p.stretch != null, k).toBe(k === K);
    }
  });
});
