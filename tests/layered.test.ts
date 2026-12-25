// 多層グラデーション (genLayered): 2 色の中間 index の符号化・復号と、階調を含む継ぎ目
import { describe, expect, it } from "vitest";
import {
  blendIndex,
  type GenResult,
  generate,
  hexToRgb,
  PRESETS,
  type PresetKey,
  toRGBA,
} from "../src/core/camo.js";

const keys = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].kind === "layered");
const res1 = (index: number): GenResult => ({ w: 1, h: 1, index: new Uint8Array([index]) });

describe("中間 index", () => {
  const pal = ["#000000", "#ff0000", "#00ff00", "#0000ff", "#ffffff", "#808080", "#102030"];
  it("7 色の全組 × 11 段が 7..237 に重複なく並ぶ", () => {
    const seen = new Set<number>();
    for (let lo = 0; lo < 7; lo++)
      for (let hi = lo + 1; hi < 7; hi++)
        for (let s = 1; s <= 11; s++) seen.add(blendIndex(7, lo, hi, s));
    expect(seen.size).toBe(231);
    expect(Math.min(...seen)).toBe(7);
    expect(Math.max(...seen)).toBe(237);
  });
  it("toRGBA は素の index をそのまま、中間 index を 2 色の按分で塗る", () => {
    expect([...toRGBA(res1(1), pal)]).toEqual([255, 0, 0, 255]);
    for (const [lo, hi, s] of [
      [0, 4, 3],
      [2, 6, 11],
      [5, 6, 1],
    ]) {
      const a = hexToRgb(pal[lo]);
      const b = hexToRgb(pal[hi]);
      const want = a.map((c, k) => Math.round(c + (b[k] - c) * (s / 12)));
      expect([...toRGBA(res1(blendIndex(7, lo, hi, s)), pal)].slice(0, 3)).toEqual(want);
    }
  });
  it("範囲外の index は黙って塗らずに例外になる", () => {
    expect(() => toRGBA(res1(238), pal)).toThrow();
    expect(() => toRGBA(res1(255), pal.slice(0, 4))).toThrow();
  });
});

describe("dry (掠れた縁)", () => {
  it("MTP だけが使い、外すと輪郭だけが変わる", () => {
    const uses = keys.filter((k) => (PRESETS[k].marks as { dry?: number }[]).some((m) => m.dry));
    expect(uses).toEqual(["mtp"]);
    const P = PRESETS.mtp;
    const marks = (P.marks as { dry?: number }[]).map((m) => ({ ...m, dry: 0 }));
    const a = generate("mtp", 256, 256, 5, 1).index;
    PRESETS.mtp = { ...P, marks };
    const b = generate("mtp", 256, 256, 5, 1).index;
    PRESETS.mtp = P;
    const changed = a.reduce((s, v, i) => s + (v === b[i] ? 0 : 1), 0) / a.length;
    expect(changed).toBeGreaterThan(0.005);
    expect(changed).toBeLessThan(0.15);
  });
});

for (const key of keys) {
  describe(key, () => {
    const P = PRESETS[key];
    const n = P.colors.length;
    it("3 シードで全色が現れ、中間色は flat でないときだけ出る。index は範囲内", () => {
      expect(n).toBeLessThanOrEqual(7);
      for (const seed of [1234, 777, 211025]) {
        const r = generate(key, 512, 512, seed, 1);
        const seen = new Set(r.index);
        for (let c = 0; c < n; c++) expect(seen.has(c), `色 ${c}`).toBe(true);
        expect([...seen].some((v) => v >= n)).toBe(!P.flat);
        expect(Math.max(...seen)).toBeLessThan(n + ((n * (n - 1)) / 2) * 11);
        expect(r.grid).toBeUndefined();
      }
    });
    it("RGB で測っても継ぎ目の段差が内部の隣接差と同程度", () => {
      const w = 384;
      const pal = P.colors.map((c) => c.hex);
      const px = toRGBA(generate(key, w, w, 777, 1), pal);
      const d = (a: number, b: number) =>
        Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2]);
      const cols = Array.from({ length: w }, (_, x) => {
        let s = 0;
        for (let y = 0; y < w; y++) s += d((y * w + x) * 4, (y * w + ((x + 1) % w)) * 4);
        return s;
      });
      const rows = Array.from({ length: w }, (_, y) => {
        let s = 0;
        for (let x = 0; x < w; x++) s += d((y * w + x) * 4, (((y + 1) % w) * w + x) * 4);
        return s;
      });
      const p90 = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length * 0.9)];
      expect(cols[w - 1]).toBeLessThan(p90(cols) * 2);
      expect(rows[w - 1]).toBeLessThan(p90(rows) * 2);
    });
    it("tileable:false・両端のスケール・極端な縦横比で完走する", () => {
      const a = generate(key, 256, 256, 5, 1);
      const b = generate(key, 256, 256, 5, 1, { tileable: false });
      expect(b.index).not.toEqual(a.index);
      expect(generate(key, 256, 256, 5, 0.4).index.length).toBe(256 * 256);
      expect(generate(key, 256, 256, 5, 10).index.length).toBe(256 * 256);
      expect(generate(key, 1024, 48, 5, 1).index.length).toBe(1024 * 48);
      expect(generate(key, 48, 1024, 5, 1).index.length).toBe(1024 * 48);
    });
    it("progress は単調増加で最後に 1", () => {
      const seen: number[] = [];
      generate(key, 256, 256, 5, 1, { progress: (f) => seen.push(f) });
      for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
      expect(seen.at(-1)).toBe(1);
    });
  });
}

// 大きな図形が数個しか入らない図案なので、被覆率の補正 (cover) が外れると面積比が崩れる。
// 代表シードでの回帰検知であり、全シードの保証ではない (低スケールほど 1 つの図形が占める割合が大きく、振れも大きい)
describe("telo_mimetico の面積比 (代表シード)", () => {
  const ratios = (w: number, h: number, seed: number, scale: number) => {
    const { index } = generate("telo_mimetico", w, h, seed, scale);
    const n = [0, 0, 0];
    for (const v of index) n[v]++;
    return n.map((c) => c / index.length);
  };
  // 参照の実測: 茶 / 緑 / サンド
  const maxDiff = (r: number[]) =>
    Math.max(...[0.37, 0.5, 0.13].map((want, c) => Math.abs(r[c] - want)));

  it.each([
    [0.7, 0.05],
    [1, 0.05],
    [2, 0.05],
    [0.4, 0.12],
  ])("×%s で参照の実測との差が %s 未満", (scale, tol) => {
    for (const seed of [1234, 777, 211025, 55436])
      expect(maxDiff(ratios(512, 512, seed, scale)), `seed ${seed}`).toBeLessThan(tol);
  });
  // 筆 1 本が布より大きくなる条件。サンドが置かれない・1 色で埋まる不具合が出たシード
  it.each([
    [512, 512, 63355],
    [1024, 256, 7922],
    [1024, 256, 3],
  ])("UI 下限の ×0.4 でも 3 色が残る (%s×%s, seed %s)", (w, h, seed) => {
    expect(Math.min(...ratios(w, h, seed, 0.4))).toBeGreaterThan(0.02);
  });
});

describe("soldier2000 (塊の群れと小斑)", () => {
  const SEEDS = [1234, 777, 211025];
  const gen = (w: number, h: number, seed: number, scale: number, opt = {}) =>
    generate("soldier2000", w, h, seed, scale, opt).index;

  it.each([
    [512, 512, 0.7, 0.08],
    [512, 512, 1, 0.06],
    [512, 512, 2, 0.06],
    [512, 1024, 1, 0.06],
    [1024, 512, 1, 0.06],
  ])("%s×%s ×%s: 面積比が参照の実測に近い", (w, h, scale, tol) => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0, 0, 0];
      for (const v of gen(w, h, seed, scale)) n[v]++;
      [0.59, 0.17, 0.05, 0.14, 0.05].forEach((want, c) => {
        expect(Math.abs(n[c] / (w * h) - want), `seed ${seed} 色 ${c}`).toBeLessThan(tol);
      });
    }
  });

  it("progress の有無で index が変わらない", () => {
    for (const seed of SEEDS)
      expect(gen(512, 512, seed, 1, { progress: () => {} })).toEqual(gen(512, 512, seed, 1));
  });

  // 描く格子の粗さは ×1.5 を超えるとプレビューと書き出しで変わる。配置まで変わると別の絵になる
  it.each([1, 3])("×%s: 768px のプレビューと 1024px の書き出しが同じ絵になる", (scale) => {
    for (const seed of SEEDS) {
      const a = gen(768, 768, seed, scale);
      const b = gen(1024, 1024, seed, scale);
      let diff = 0;
      for (let y = 0; y < 768; y++)
        for (let x = 0; x < 768; x++) {
          const q = Math.floor(((y + 0.5) * 4) / 3) * 1024 + Math.floor(((x + 0.5) * 4) / 3);
          if (a[y * 768 + x] !== b[q]) diff++;
        }
      expect(diff / 768 ** 2, `seed ${seed}`).toBeLessThan(0.03);
    }
  });

  /** marks を差し替えて生成する */
  type Mark = { on?: number };
  const withMarks = (pick: (marks: Mark[]) => Mark[], seed: number, scale: number) => {
    const P = PRESETS.soldier2000;
    PRESETS.soldier2000 = { ...P, marks: pick(P.marks as Mark[]) };
    try {
      return gen(512, 512, seed, scale);
    } finally {
      PRESETS.soldier2000 = P;
    }
  };

  it.each([1, 2])("×%s: 小斑は載る塊の内側に収まり、外すと塊の輪郭は変わらない", (scale) => {
    for (const seed of SEEDS) {
      const base = withMarks((m) => m.filter((v) => v.on == null), seed, scale);
      // 地に散る小斑も「茶 → 暗緑」になり、塊からのはみ出しと区別できない。外して数える
      const pairs = new Set<string>();
      withMarks((m) => m.filter((v) => v.on !== -1), seed, scale).forEach((v, i) => {
        if (v !== base[i]) pairs.add(`${base[i]}>${v}`);
      });
      expect([...pairs].sort(), `seed ${seed}`).toEqual(["3>4", "4>3"]);
      // 小斑の画素の隣は、小斑を外せば同じ色。縁をまたぐ小斑は、同色の塊へ食い込んでも検知できる
      let cross = 0;
      gen(512, 512, seed, scale).forEach((v, i) => {
        if (v === base[i]) return;
        const x = i % 512;
        const y = i - x;
        for (const j of [
          y + ((x + 1) % 512),
          y + ((x + 511) % 512),
          (i + 512) % 512 ** 2,
          (i + 512 * 511) % 512 ** 2,
        ])
          if (base[j] !== base[i]) cross++;
      });
      expect(cross, `seed ${seed}`).toBe(0);
    }
  });

  it("小斑の版 (on) を末尾以外に置くと例外になる", () => {
    expect(() => withMarks((m) => [...m.slice(4), ...m.slice(0, 4)], 1, 1)).toThrow("末尾");
  });
});

describe("flachentarn58 (ちぎれた縁と、寸法の丸めに強い配置)", () => {
  const SEEDS = [1234, 777, 211025];
  const gen = (w: number, h: number, seed: number, scale: number, opt = {}) =>
    generate("flachentarn58", w, h, seed, scale, opt).index;

  it.each([
    [512, 512, 0.4],
    [512, 512, 0.7],
    [512, 512, 1],
    [512, 512, 2],
    [512, 1024, 1],
    [1024, 512, 1],
  ])("%s×%s ×%s: 面積比が参照の実測に近い", (w, h, scale) => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0, 0];
      for (const v of gen(w, h, seed, scale)) n[v]++;
      [0.32, 0.39, 0.22, 0.07].forEach((want, c) => {
        expect(Math.abs(n[c] / (w * h) - want), `seed ${seed} 色 ${c}`).toBeLessThan(0.07);
      });
    }
  });

  it("progress の有無で index が変わらない", () => {
    for (const seed of SEEDS)
      expect(gen(512, 512, seed, 1, { progress: () => {} })).toEqual(gen(512, 512, seed, 1));
  });

  // 縮小プレビューは高さの丸めで縦横比がわずかに変わる。配置まで変わると 2 割以上の画素が違う絵になる
  it.each([
    [1024, 1024, 1],
    [1240, 1754, 1],
    [1240, 1754, 5],
    [1200, 630, 4],
    [600, 609, 4], // 縦横比が 1/24 刻みの境目。元の寸法 (full) を渡さないと揃わない
  ])("%s×%s ×%s: 長辺 768px のプレビューと書き出しが同じ絵になる", (W, H, scale) => {
    const k = 768 / Math.max(W, H);
    const w = Math.round(W * k);
    const h = Math.round(H * k);
    const a = gen(w, h, 777, scale, { full: { w: W, h: H } });
    const b = gen(W, H, 777, scale);
    let diff = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = Math.floor(((y + 0.5) * H) / h) * W + Math.floor(((x + 0.5) * W) / w);
        if (a[y * w + x] !== b[q]) diff++;
      }
    expect(diff / (w * h)).toBeLessThan(0.05);
  });

  it("frill が縁を細かくちぎり、面積は変えない", () => {
    const P = PRESETS.flachentarn58;
    const measure = () => {
      const m = gen(512, 512, 1234, 1);
      let edge = 0;
      let ground = 0;
      m.forEach((v, i) => {
        if (v === 0) ground++;
        if (i % 512 < 511 && v !== m[i + 1]) edge++;
      });
      return { edge, ground: ground / m.length };
    };
    const on = measure();
    PRESETS.flachentarn58 = {
      ...P,
      marks: (P.marks as object[]).map((M) => ({ ...M, frill: undefined })),
    };
    try {
      const off = measure();
      expect(on.edge).toBeGreaterThan(off.edge * 1.2);
      expect(Math.abs(on.ground - off.ground)).toBeLessThan(0.05);
    } finally {
      PRESETS.flachentarn58 = P;
    }
  });

  // 塊 1 つで目標の面積を超える低スケールで、胴体が消えて縁の粒だけの数珠にならない
  it("×0.7 でも青緑の塊がばらけない", () => {
    for (const seed of SEEDS) {
      const m = gen(512, 512, seed, 0.7);
      const seen = new Uint8Array(m.length);
      let parts = 0;
      m.forEach((v, s) => {
        if (v !== 3 || seen[s]) return;
        parts++;
        const stack = [s];
        seen[s] = 1;
        for (let i = stack.pop(); i !== undefined; i = stack.pop()) {
          const x = i % 512;
          for (const j of [
            i - x + ((x + 1) % 512),
            i - x + ((x + 511) % 512),
            (i + 512) % m.length,
            (i + m.length - 512) % m.length,
          ])
            if (m[j] === 3 && !seen[j]) {
              seen[j] = 1;
              stack.push(j);
            }
        }
      });
      expect(parts, `seed ${seed}`).toBeLessThan(8);
    }
  });

  it("frill / bare / snap を使うのは flachentarn58 だけ", () => {
    for (const k of keys) {
      const P = PRESETS[k];
      const uses = P.snap || (P.marks as { frill?: 1; bare?: 1 }[]).some((M) => M.frill || M.bare);
      expect(!!uses, k).toBe(k === "flachentarn58");
    }
  });
});
