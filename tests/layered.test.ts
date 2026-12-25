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

describe("jgsdf1 (尖った腕の塊)", () => {
  it.each([0.7, 1, 2])("×%s で面積比が参照の実測に近い", (scale) => {
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate("jgsdf1", 512, 512, seed, scale);
      const n = [0, 0, 0, 0];
      for (const v of index) n[v]++;
      // 参照の実測: 地 / 緑 / 赤茶 / チャコール
      for (const [c, want] of [0.38, 0.21, 0.145, 0.27].entries())
        expect(Math.abs(n[c] / index.length - want), `seed ${seed} 色 ${c}`).toBeLessThan(0.06);
    }
  });
  it("progress の有無で絵が変わらない", () => {
    const a = generate("jgsdf1", 512, 512, 777, 1).index;
    expect(generate("jgsdf1", 512, 512, 777, 1, { progress: () => {} }).index).toEqual(a);
  });
  // 配置の判定が画素数や辺の丸めに左右されると、書き出しがプレビューと別の絵になる (画素の 2 割以上が変わる)
  it.each([
    [384, 384, 1536, 1536, 2],
    [543, 768, 1240, 1754, 1.2],
    [536, 768, 1668, 2388, 1],
    [768, 321, 3440, 1440, 2],
    [768, 64, 4096, 256, 1],
  ])("%s×%s のプレビューと %s×%s の書き出しが同じ絵 (×%s)", (w, h, W, H, scale) => {
    // 短辺が下限 64px に引き上げられたプレビューは縦横比が別物なので、元の寸法 (full) を渡したときだけ一致する
    const opt = Math.min(w, h) === 64 ? { full: { w: W, h: H } } : {};
    const a = generate("jgsdf1", w, h, 1234, scale, opt).index;
    const b = generate("jgsdf1", W, H, 1234, scale).index;
    let diff = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = Math.floor(((y + 0.5) * H) / h) * W + Math.floor(((x + 0.5) * W) / w);
        if (b[p] !== a[y * w + x]) diff++;
      }
    expect(diff / a.length).toBeLessThan(0.1);
  });
  it("aspectEdge は layered の中で jgsdf1 だけが使う", () => {
    expect(keys.filter((k) => PRESETS[k].aspectEdge)).toEqual(["jgsdf1"]);
  });
  it("halo は jgsdf1 だけが使い、外すと地色の線が消える", () => {
    type M = { halo?: number };
    expect(keys.filter((k) => (PRESETS[k].marks as M[]).some((m) => m.halo))).toEqual(["jgsdf1"]);
    const ground = () =>
      generate("jgsdf1", 384, 384, 5, 1).index.reduce((s, v) => s + (v === 0 ? 1 : 0), 0);
    const P = PRESETS.jgsdf1;
    const on = ground();
    try {
      PRESETS.jgsdf1 = { ...P, marks: (P.marks as M[]).map((m) => ({ ...m, halo: 0 })) };
      expect(ground()).toBeLessThan(on);
    } finally {
      PRESETS.jgsdf1 = P;
    }
  });
});
