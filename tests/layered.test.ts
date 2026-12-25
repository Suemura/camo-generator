// 多層グラデーション (genLayered): 2 色の中間 index の符号化・復号と、階調を含む継ぎ目
import { describe, expect, it } from "vitest";
import {
  blendIndex,
  type GenResult,
  generate,
  genLayered,
  hexToRgb,
  PRESETS,
  type Preset,
  type PresetKey,
  sawTooth,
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
      if (!P.flat) expect(n).toBeLessThanOrEqual(7); // 中間色の index が Uint8 に収まる上限。平塗りは使わない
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
  it("halo は jgsdf1 と mitchell53 だけが使い、外すと地色の線が消える", () => {
    type M = { halo?: number };
    expect(keys.filter((k) => (PRESETS[k].marks as M[]).some((m) => m.halo))).toEqual([
      "jgsdf1",
      "mitchell53",
    ]);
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

describe("jigsaw56 (片側の縁)", () => {
  const SEEDS = [1234, 777, 211025];
  const [BLACK, WHITE] = [3, 4];
  const gen = (w: number, h: number, seed: number, scale: number, opt = {}) =>
    generate("jigsaw56", w, h, seed, scale, opt).index;
  const ratios = (index: Uint8Array) => {
    const n = [0, 0, 0, 0, 0];
    for (const v of index) n[v]++;
    return n.map((c) => c / index.length);
  };

  it("shade / glint を使うのは jigsaw56 だけ", () => {
    const uses = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].shade || PRESETS[k].glint,
    );
    expect(uses).toEqual(["jigsaw56"]);
  });

  it.each([
    [512, 512, 0.7],
    [512, 512, 1],
    [512, 512, 2],
    [512, 1024, 1],
    [1024, 512, 1],
  ])("%s×%s ×%s: 面積比が参照の実測に近い", (w, h, scale) => {
    for (const seed of SEEDS) {
      const r = ratios(gen(w, h, seed, scale));
      [0.325, 0.315, 0.275, 0.065, 0.02].forEach((want, c) => {
        expect(Math.abs(r[c] - want), `seed ${seed} 色 ${c}`).toBeLessThan(c < 3 ? 0.12 : 0.04);
      });
    }
  });

  it.each([0.4, 5, 10])("×%s でも黒と白の縁が残る", (scale) => {
    for (const seed of SEEDS) {
      const r = ratios(gen(512, 512, seed, scale));
      expect(r[BLACK]).toBeGreaterThan(0.02);
      expect(r[WHITE]).toBeGreaterThan(0.01);
      expect(r[WHITE]).toBeLessThan(0.06);
    }
  });

  it("縁は大塊の上に載るだけで、番号の大きい色の側には食い込まない", () => {
    const P = PRESETS.jigsaw56;
    const a = gen(512, 512, 777, 1);
    PRESETS.jigsaw56 = { ...P, shade: undefined, glint: undefined };
    const b = gen(512, 512, 777, 1);
    PRESETS.jigsaw56 = { ...P, glint: undefined };
    const c = gen(512, 512, 777, 1);
    PRESETS.jigsaw56 = P;
    const pairs = (from: Uint8Array, to: Uint8Array) => {
      const seen = new Set<string>();
      to.forEach((v, k) => {
        if (v !== from[k]) seen.add(`${from[k]}>${v}`);
      });
      return [...seen].sort();
    };
    expect([...new Set(b)].sort()).toEqual([0, 1, 2]);
    // 白は、影まで刷った面のうち下の色だけを塗る (最上位の黒には載らない)
    expect(pairs(c, a)).toEqual([`0>${WHITE}`, `1>${WHITE}`, `2>${WHITE}`]);
    // 影は緑と赤褐色の側だけに落ちる (最上位のカーキには落ちない)。残りは小さな切れ端の片付け
    expect(pairs(b, c)).toEqual(expect.arrayContaining([`0>${BLACK}`, `1>${BLACK}`]));
    expect(pairs(b, c)).not.toContain(`2>${BLACK}`);
  });

  it("progress の有無で index が変わらない", () => {
    for (const seed of SEEDS)
      expect(gen(512, 512, seed, 1, { progress: () => {} })).toEqual(gen(512, 512, seed, 1));
  });

  // 塊が縦に詰まる横長の布では、影のずれも同じ比で縮める。縮めないと塊の間が黒で埋まる
  it.each([
    [1024, 256, 0.7],
    [512, 512, 0.4],
  ])("%s×%s ×%s: 塊が詰まっても黒が増えない", (w, h, scale) => {
    const black = SEEDS.map((seed) => ratios(gen(w, h, seed, scale))[BLACK]);
    expect(black.reduce((a, b) => a + b) / SEEDS.length).toBeLessThan(0.075);
  });

  it("影を刷った面に細かい切れ端が残らない", () => {
    const P = PRESETS.jigsaw56;
    PRESETS.jigsaw56 = { ...P, glint: undefined };
    const n = 512;
    const index = gen(n, n, 777, 1);
    PRESETS.jigsaw56 = P;
    const seen = new Uint8Array(n * n);
    let smallest = n * n;
    for (let i = 0; i < n * n; i++) {
      if (seen[i]) continue;
      const stack = [i];
      seen[i] = 1;
      let area = 0;
      for (let k = stack.pop(); k !== undefined; k = stack.pop()) {
        area++;
        const x = k % n;
        const y = (k - x) / n;
        for (const q of [
          y * n + ((x + 1) % n),
          y * n + ((x + n - 1) % n),
          ((y + 1) % n) * n + x,
          ((y + n - 1) % n) * n + x,
        ])
          if (!seen[q] && index[q] === index[i]) {
            seen[q] = 1;
            stack.push(q);
          }
      }
      smallest = Math.min(smallest, area);
    }
    // 600 は PRESETS.jigsaw56 の shade.min (512px・scale 1 での px²)
    expect(smallest).toBeGreaterThanOrEqual(600);
  });

  // 768px のプレビューと書き出しを画素ごとに比べ、不一致率と白の面積比 (書き出し / プレビュー) を返す
  const versusPreview = (w: number, h: number, scale: number) => {
    const k = 768 / Math.max(w, h);
    const [pw, ph] = [Math.round(w * k), Math.round(h * k)];
    const a = gen(pw, ph, 777, scale);
    const b = gen(w, h, 777, scale, { ref: { w: pw, h: ph } });
    let diff = 0;
    for (let y = 0; y < ph; y++)
      for (let x = 0; x < pw; x++) {
        const q = Math.floor(((y + 0.5) * h) / ph) * w + Math.floor(((x + 0.5) * w) / pw);
        if (a[y * pw + x] !== b[q]) diff++;
      }
    return { diff: diff / (pw * ph), white: ratios(b)[WHITE] / ratios(a)[WHITE] };
  };

  // 1170×2532 ×2.65 は、出力の画素数から格子数を決めると 1 つずれて別の絵になる (不一致 約 30%)
  it.each([
    [1024, 1024, 1],
    [1170, 2532, 2.65],
  ])("%s×%s ×%s: 768px のプレビューと書き出しが同じ絵になる", (w, h, scale) => {
    expect(versusPreview(w, h, scale).diff).toBeLessThan(0.1);
  });

  // 線の下限を出力画素で決めると、書き出しの白がプレビューの半分ほどに減る
  it.each([5, 10])("×%s でも白の量がプレビューと書き出しで揃う", (scale) => {
    const { white } = versusPreview(1536, 1536, scale);
    expect(white).toBeGreaterThan(0.7);
    expect(white).toBeLessThan(1.4);
  });
});

describe("flachentarn58 (ちぎれた縁)", () => {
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

  it("frill を使うのは flachentarn58 と mitchell53、bare は flachentarn58 だけ", () => {
    const users = (name: "frill" | "bare") =>
      keys.filter((k) => (PRESETS[k].marks as { frill?: 1; bare?: 1 }[]).some((M) => M[name]));
    expect(users("frill")).toEqual(["flachentarn58", "mitchell53"]);
    expect(users("bare")).toEqual(["flachentarn58"]);
  });
});

describe("vsr93 (縦に流れる塊)", () => {
  // 参照の実測 タン 0.34 / 緑 0.54 / 茶 0.12。細長い布でも版が欠けず、比が大きく崩れない
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 2],
    [256, 1024, 1],
    [1024, 256, 1],
    [512, 512, 0.4],
  ]) {
    it(`${w}×${h} ×${scale}: 面積比が実測に近く、どの版も横より縦に長い`, () => {
      for (const seed of [1234, 777, 211025]) {
        const { index } = generate("vsr93", w, h, seed, scale);
        const n = [0, 0, 0];
        let [across, down] = [0, 0]; // 横に進む間と縦に進む間に、色が変わる回数
        for (let i = 0; i < index.length; i++) {
          n[index[i]]++;
          if ((i + 1) % w && index[i] !== index[i + 1]) across++;
          if (i + w < index.length && index[i] !== index[i + w]) down++;
        }
        [0.34, 0.54, 0.12].forEach((v, c) => {
          expect(Math.abs(n[c] / index.length - v)).toBeLessThan(0.06);
        });
        if (scale >= 1) expect(across / down).toBeGreaterThan(1.2);
      }
    });
  }
});

describe("flora98 (横へ流れる塊)", () => {
  const SEEDS = [1234, 777, 211025];
  const gen = (w: number, h: number, seed: number, scale: number, opt = {}) =>
    generate("flora98", w, h, seed, scale, opt).index;

  it.each([
    [512, 512, 0.4],
    [512, 512, 0.7],
    [512, 512, 1],
    [512, 512, 2],
    [512, 1024, 1],
    [1024, 512, 1],
  ])("%s×%s ×%s: 面積比が参照の実測に近い", (w, h, scale) => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0];
      for (const v of gen(w, h, seed, scale)) n[v]++;
      [0.43, 0.34, 0.23].forEach((want, c) => {
        expect(Math.abs(n[c] / (w * h) - want), `seed ${seed} 色 ${c}`).toBeLessThan(0.06);
      });
    }
  });

  it("塊は横に長い (水平に近い境界が垂直に近い境界の約 2 倍)", () => {
    for (const seed of SEEDS) {
      const m = gen(512, 512, seed, 1);
      let horiz = 0;
      let vert = 0;
      m.forEach((v, i) => {
        if (v !== m[(i + 512) % m.length]) horiz++;
        if (v !== m[i % 512 === 511 ? i - 511 : i + 1]) vert++;
      });
      expect(horiz / vert, `seed ${seed}`).toBeGreaterThan(1.6);
      expect(horiz / vert, `seed ${seed}`).toBeLessThan(2.6);
    }
  });

  it("progress の有無で index が変わらない", () => {
    for (const seed of SEEDS)
      expect(gen(512, 512, seed, 1, { progress: () => {} })).toEqual(gen(512, 512, seed, 1));
  });
});

describe("ttsko84 (枝の太い帯)", () => {
  const SEEDS = [1234, 777, 211025];
  const P = PRESETS.ttsko84;
  const gen = (seed: number, scale: number) => generate("ttsko84", 256, 256, seed, scale).index;

  it("3 色だけを使い、面積比が参照に近い", () => {
    for (const seed of SEEDS) {
      const m = gen(seed, 1);
      const area = [0, 0, 0];
      for (const v of m) area[v]++;
      expect(area[0] + area[1] + area[2]).toBe(m.length);
      [0.18, 0.46, 0.35].forEach((v, c) => {
        expect(Math.abs(area[c] / m.length - v), `seed ${seed} color ${c}`).toBeLessThan(0.07);
      });
    }
  });

  it("どのスケールでも 3 色が残る", () => {
    for (const seed of SEEDS)
      for (const scale of [0.4, 0.7, 2, 5, 10])
        expect(new Set(gen(seed, scale)).size, `${seed} ×${scale}`).toBe(3);
  });

  it("赤褐色は、カーキに掛かる位置へ寄せて刷る (beside)", () => {
    /** 赤褐色の輪郭のうち、カーキに接する割合 (3 シードの平均) */
    const touch = () => {
      let khaki = 0;
      let all = 0;
      for (const seed of SEEDS) {
        const m = gen(seed, 1);
        m.forEach((v, i) => {
          if (v !== 2 || i % 256 === 255) return;
          if (m[i + 1] !== 2) all++;
          if (m[i + 1] === 0) khaki++;
        });
      }
      return khaki / all;
    };
    const on = touch();
    PRESETS.ttsko84 = {
      ...P,
      marks: (P.marks as { draw: object[] }[]).map((M) => ({
        ...M,
        draw: M.draw.map((D) => ({ ...D, beside: undefined })),
      })),
    };
    try {
      expect(on).toBeGreaterThan(touch());
    } finally {
      PRESETS.ttsko84 = P;
    }
  });

  it("limb の armR を使うのは ttsko84 / vz95 / vz60 / m59es / pla_oceanic90 と、TAZ 90・K17 の図案だけ", () => {
    for (const k of keys) {
      const uses = (PRESETS[k].marks as { draw?: { armR?: 1 }[] }[]).some((M) =>
        M.draw?.some((D) => D.armR),
      );
      expect(uses, k).toBe(
        [
          "ttsko84",
          "vz95",
          "vz60",
          "m59es",
          "taz90",
          "taz07",
          "mut16",
          "k17_navy",
          "k17_coast",
          "pla_oceanic90",
        ].includes(k),
      );
    }
  });
});

describe("vz60 (黒地に大きな塊と、砂色の内側の島)", () => {
  const SEEDS = [1234, 777, 211025];
  const P = PRESETS.vz60;
  const area = (w: number, h: number, seed: number, scale: number) => {
    const { index } = generate("vz60", w, h, seed, scale);
    const n = [0, 0, 0, 0, 0];
    for (const v of index) n[v]++;
    return n.map((c) => c / index.length);
  };

  it("5 色だけを使い、面積比が参照に近い", () => {
    for (const seed of SEEDS) {
      const a = area(256, 256, seed, 1);
      expect(a.reduce((x, y) => x + y)).toBeCloseTo(1);
      [0.48, 0.22, 0.165, 0.105, 0.035].forEach((v, c) => {
        expect(Math.abs(a[c] - v), `seed ${seed} color ${c}`).toBeLessThan(0.06);
      });
    }
  });

  it("低スケール・横長・縦長でも 5 色が残り、1 色に偏らない", () => {
    for (const seed of SEEDS)
      for (const [w, h, scale] of [
        [256, 256, 0.4],
        [256, 256, 0.7],
        [384, 128, 0.7],
        [128, 384, 0.7],
        [256, 256, 10],
      ]) {
        const a = area(w, h, seed, scale);
        expect(Math.min(...a), `${seed} ${w}x${h} ×${scale}`).toBeGreaterThan(0);
        expect(Math.max(...a), `${seed} ${w}x${h} ×${scale}`).toBeLessThan(0.7);
      }
  });

  // 横長の低スケールでは、砂色の小片が後の欠片除去で消え、島だけが別の色の上に残りうる
  it.each([
    [256, 256, 1],
    [384, 128, 0.7],
  ])("タンの島は砂色の内側だけに載る (%dx%d ×%d)", (w, h, scale) => {
    // 29: 載せる前の小片除去 (rim) が無いと、横長で島がはみ出すシード
    for (const seed of [...SEEDS, 1, 2, 3, 4, 5, 6, 29]) {
      const m = generate("vz60", w, h, seed, scale).index;
      let stray = 0;
      m.forEach((v, i) => {
        if (v !== 4) return;
        const x = i % w;
        const y = Math.floor(i / w);
        for (const j of [
          y * w + ((x + 1) % w),
          y * w + ((x + w - 1) % w),
          ((y + 1) % h) * w + x,
          ((y + h - 1) % h) * w + x,
        ])
          if (m[j] !== 2 && m[j] !== 4) stray++;
      });
      expect(stray, `seed ${seed}`).toBe(0);
    }
  });

  it("least が無いと、横長の低スケールでタンが消えるシードがある", () => {
    PRESETS.vz60 = {
      ...P,
      marks: (P.marks as object[]).map((M) => ({ ...M, least: undefined })),
    };
    try {
      const gone = [1, 2, 3, 4, 5, 6].filter((s) => area(384, 128, s, 0.7)[4] === 0);
      expect(gone.length).toBeGreaterThan(0);
      PRESETS.vz60 = P;
      for (const s of gone) expect(area(384, 128, s, 0.7)[4]).toBeGreaterThan(0);
    } finally {
      PRESETS.vz60 = P;
    }
  });

  it("least / rim を使うのは vz60 だけ", () => {
    for (const k of keys) {
      const uses = (PRESETS[k].marks as { least?: number; rim?: number }[]).some(
        (M) => M.least || M.rim,
      );
      expect(uses, k).toBe(k === "vz60");
    }
  });
});

describe("bme (濃淡の地と三角片)", () => {
  const inkOf = (P: (typeof PRESETS)["bme"]) =>
    ((P.marks ?? []) as { draw?: { ink: string }[] }[]).flatMap(
      (m) => m.draw?.map((d) => d.ink) ?? [],
    );
  it("tri を使うのは bme だけ", () => {
    expect(keys.filter((k) => inkOf(PRESETS[k]).includes("tri"))).toEqual(["bme"]);
  });
  // 参照の実測: 青緑 0.179 / 茶 0.137 / 淡い灰緑 (グレーグリーンと白の 3:1) 0.136 / 白 0.042、地 (2 色の濃淡) は約 0.46
  it.each([
    [512, 512, 1, 0.08],
    [512, 512, 2, 0.08],
    [256, 1024, 1, 0.08],
    // 模様に対して布が低く、塊が数個しか入らないので振れが大きい
    [1024, 256, 1, 0.15],
  ])("%s×%s ×%s: 面積比が実測に近く、地は明暗の両端まで階調がある", (w, h, scale, tol) => {
    const mid = new Set(Array.from({ length: 11 }, (_, i) => blendIndex(7, 0, 1, i + 1)));
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate("bme", w, h, seed, scale);
      const n = new Array(256).fill(0);
      for (const v of index) n[v]++;
      const r = (v: number) => n[v] / index.length;
      const ground = r(0) + r(1) + [...mid].reduce((s, v) => s + r(v), 0);
      for (const [got, want] of [
        [r(3), 0.179],
        [r(4), 0.137],
        [r(blendIndex(7, 2, 5, 3)), 0.136],
        [r(5), 0.042],
        [ground, 0.46],
      ])
        expect(Math.abs(got - want), `seed ${seed}`).toBeLessThan(tol);
      for (const v of [0, 1, 2, 6, ...mid]) expect(n[v], `段 ${v}`).toBeGreaterThan(0);
    }
  });
});

describe("m2015hu (硬い境界の重ね刷りと途切れた枝)", () => {
  // 参照の実測: サンド / ダークタン / 銅茶 / オリーブ / 緑 / 焦げ茶 / クリーム
  const REF = [0.28, 0.15, 0.125, 0.1, 0.205, 0.085, 0.05];
  const SEEDS = [1234, 777, 211025];

  for (const [w, h, scale, tol] of [
    [512, 512, 1, 0.06],
    [512, 512, 2, 0.05],
    [256, 1024, 1, 0.08],
    [1024, 256, 1, 0.08],
  ]) {
    it(`${w}×${h} ×${scale}: 面積比が実測に近く、中間色を含まない`, () => {
      for (const seed of SEEDS) {
        const { index } = generate("m2015hu", w, h, seed, scale);
        const n = new Array(7).fill(0);
        for (const c of index) n[c]++; // 7 以上 (中間色) が混ざると合計が合わなくなる
        expect(n.slice(0, 7).reduce((a, b) => a + b)).toBe(w * h);
        REF.forEach((v, c) => {
          expect(Math.abs(n[c] / index.length - v), `色 ${c}`).toBeLessThan(tol);
        });
      }
    });
  }

  it("低スケールでも 7 色がすべて残る", () => {
    for (const seed of SEEDS) {
      expect(new Set(generate("m2015hu", 512, 512, seed, 0.4).index).size).toBe(7);
    }
  });

  it("途切れた枝 (trail) を使う layered は m2015hu だけ", () => {
    const users = (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).filter(
      (k) => PRESETS[k].kind === "layered" && JSON.stringify(PRESETS[k]).includes('"trail"'),
    );
    expect(users).toEqual(["m2015hu"]);
  });
});

describe("mkk38 (突起のある大きな塊)", () => {
  it("amoeba / clear を使うのは mkk38 だけ", () => {
    type M = { draw?: { ink: string; clear?: number }[] };
    const uses = keys.filter((k) =>
      (PRESETS[k].marks as M[]).some((m) =>
        m.draw?.some((d) => d.ink === "amoeba" || d.clear != null),
      ),
    );
    expect(uses).toEqual(["mkk38"]);
  });
  it.each([
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [256, 1024, 1],
    [1024, 256, 1],
  ])("%i×%i ×%f: 赤褐色の面積比が目標に合う", (w, h, scale) => {
    for (const seed of [1234, 777, 211025]) {
      for (const tileable of [true, false]) {
        const { index } = generate("mkk38", w, h, seed, scale, { tileable });
        const red = index.reduce((n, v) => n + v, 0) / index.length;
        expect(Math.abs(red - 0.32), `seed ${seed}`).toBeLessThan(0.02);
      }
    }
  });
  it("塊の大半は独立し、突起の間に深い湾がある", () => {
    const S = 512;
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate("mkk38", S, S, seed, 2);
      const seen = new Uint8Array(S * S);
      let blobs = 0;
      let area = 0;
      let edge = 0;
      for (let s = 0; s < index.length; s++) {
        if (seen[s] || !index[s]) continue;
        blobs++;
        const stack = [s];
        seen[s] = 1;
        while (stack.length) {
          const i = stack.pop() as number;
          const x = i % S;
          area++;
          for (const j of [
            i - x + ((x + 1) % S),
            i - x + ((x + S - 1) % S),
            (i + S) % index.length,
            (i + index.length - S) % index.length,
          ]) {
            if (!index[j]) edge++;
            else if (!seen[j]) {
              seen[j] = 1;
              stack.push(j);
            }
          }
        }
      }
      // 15 個を置く。いくつかは触れてよいが、大半は独立している
      expect(blobs, `seed ${seed}`).toBeGreaterThanOrEqual(10);
      // 周長² ÷ 面積 (塊 1 個あたり)。画素の辺で数えた円は 20 前後で、突起が多いほど増える
      expect(edge ** 2 / area / blobs, `seed ${seed}`).toBeGreaterThan(45);
    }
  });
});

describe("m89yu / mmdu02 (同じ図案の色替え)", () => {
  const SEEDS = [1234, 777, 211025];
  const gen = (key: "m89yu" | "mmdu02", seed: number, scale: number) =>
    generate(key, 256, 256, seed, scale).index;

  it("2 つは同じ形で、色だけが違う", () => {
    for (const seed of SEEDS) expect(gen("mmdu02", seed, 1)).toEqual(gen("m89yu", seed, 1));
    expect(PRESETS.mmdu02.colors).not.toEqual(PRESETS.m89yu.colors);
  });

  it("5 色だけを使い、どの色も面積がほぼ揃う", () => {
    for (const seed of SEEDS) {
      const m = gen("m89yu", seed, 1);
      const area = [0, 0, 0, 0, 0];
      for (const v of m) area[v]++;
      expect(area.reduce((a, b) => a + b)).toBe(m.length);
      [0.19, 0.24, 0.19, 0.2, 0.18].forEach((v, c) => {
        expect(Math.abs(area[c] / m.length - v), `seed ${seed} color ${c}`).toBeLessThan(0.07);
      });
    }
  });

  it("どのスケールでも 5 色が残る", () => {
    for (const seed of SEEDS)
      for (const scale of [0.4, 0.7, 2, 5, 10])
        expect(new Set(gen("m89yu", seed, scale)).size, `${seed} ×${scale}`).toBe(5);
  });
});

describe("vz95 (縦に噛み合う面と、枝分かれする図形)", () => {
  const SEEDS = [1234, 777, 211025];
  const gen = (seed: number, scale: number) => generate("vz95", 256, 256, seed, scale).index;

  it("4 色だけを使い、面積比が参照に近い", () => {
    for (const seed of SEEDS) {
      const m = gen(seed, 1);
      const area = [0, 0, 0, 0];
      for (const v of m) area[v]++;
      expect(area[0] + area[1] + area[2] + area[3]).toBe(m.length);
      [0.36, 0.31, 0.11, 0.21].forEach((v, c) => {
        expect(Math.abs(area[c] / m.length - v), `seed ${seed} color ${c}`).toBeLessThan(0.07);
      });
    }
  });

  it("どのスケールでも 4 色が残る", () => {
    for (const seed of SEEDS)
      for (const scale of [0.4, 0.7, 2, 5, 10])
        expect(new Set(gen(seed, scale)).size, `${seed} ×${scale}`).toBe(4);
  });

  // 今の比は 3.2。onBrown か avoid を外すと 2.3 に下がる
  it("明緑の輪郭は、茶よりオリーブに多く接する (onBrown / avoid)", () => {
    const touch = [0, 0, 0, 0];
    for (const seed of SEEDS) {
      const m = gen(seed, 1);
      m.forEach((v, i) => {
        if (v === 2 && i % 256 !== 255 && m[i + 1] !== 2) touch[m[i + 1]]++;
      });
    }
    expect(touch[1]).toBeGreaterThan(touch[0] * 2.7);
  });
});

describe("m59es (地色の抜きに半透明の版を重ねる)", () => {
  const SEEDS = [1234, 777, 211025];
  const P = PRESETS.m59es;
  const gen = (seed: number, scale: number, over: object = {}) => {
    PRESETS.m59es = { ...P, ...over };
    try {
      return generate("m59es", 256, 256, seed, scale).index;
    } finally {
      PRESETS.m59es = P;
    }
  };

  it("面積比が参照に近い", () => {
    for (const seed of SEEDS) {
      const m = gen(seed, 1);
      const area = new Array(9).fill(0);
      for (const v of m) area[v]++;
      expect(area.reduce((a, b) => a + b)).toBe(m.length);
      [0.45, 0.037, 0.114, 0.004, 0.158, 0.038, 0.008, 0.133, 0.055].forEach((v, c) => {
        expect(Math.abs(area[c] / m.length - v), `seed ${seed} color ${c}`).toBeLessThan(0.05);
      });
    }
  });

  it("白・黄緑・橙は、布の白を残した所にだけ出る", () => {
    for (const seed of SEEDS) {
      const marks = P.marks as { color: number }[];
      // minFrag は重なり方で消える欠片が変わるので、比べるときは止める
      const cloth = gen(seed, 1, { marks: marks.filter((M) => M.color === 1), minFrag: 0 });
      const all = gen(seed, 1, { minFrag: 0 });
      let orange = 0;
      for (let i = 0; i < all.length; i++) {
        const bare = cloth[i] === 1;
        if ([1, 3, 5].includes(all[i]) !== (bare && all[i] < 7))
          throw new Error(`seed ${seed} 画素 ${i}: 白 ${bare} に色 ${all[i]}`);
        if (all[i] === 5) orange++;
      }
      expect(orange).toBeGreaterThan(0);
    }
  });

  it("重なりの色は、重なりの無い版の形を変えずに塗り分けるだけ", () => {
    /** 重なりの色を、最後に刷った版の色に戻す対応 */
    const top = [0, 1, 2, 2, 4, 4, -1, 7, 7];
    for (const seed of SEEDS) {
      const mixed = gen(seed, 1, { minFrag: 0 });
      const plain = gen(seed, 1, { minFrag: 0, overprint: undefined });
      mixed.forEach((v, i) => {
        // 緑と赤の重なり (橙の上の緑も橙のまま) だけは、後から刷る緑が覆う
        if (v === 6 || (v === 5 && plain[i] === 2)) expect(plain[i]).toBe(2);
        else if (plain[i] !== top[v])
          throw new Error(`seed ${seed} 画素 ${i}: ${plain[i]} と ${v}`);
      });
    }
  });

  it("どのスケールでも 4 つの版と、白・黒が赤に重なった色が残る", () => {
    for (const seed of SEEDS)
      for (const scale of [0.4, 0.7, 2, 5, 10]) {
        const seen = new Set(gen(seed, scale));
        for (const c of [0, 1, 2, 4, 5, 7, 8])
          expect(seen.has(c), `${seed} ×${scale} 色 ${c}`).toBe(true);
      }
  });

  it("面積の狭い重なり (黄緑、緑+赤) も出る", () => {
    for (const seed of SEEDS) {
      const seen = new Set(gen(seed, 2));
      for (const c of [3, 6]) expect(seen.has(c), `seed ${seed} 色 ${c}`).toBe(true);
    }
  });

  it("平塗りで重なりを持つのは m59es と m64pt だけ", () => {
    expect(keys.filter((k) => PRESETS[k].overprint)).toEqual(["m59es", "m64pt"]);
  });
});

describe("mitchell53 (円弧の連なる雲形)", () => {
  const SEEDS = [1234, 777, 211025];
  type Mark = { frill?: object[]; halo?: number };
  const P = PRESETS.mitchell53;
  const withMarks = <T>(edit: (m: Mark, i: number) => Mark, run: () => T): T => {
    PRESETS.mitchell53 = { ...P, marks: (P.marks as Mark[]).map(edit) };
    try {
      return run();
    } finally {
      PRESETS.mitchell53 = P;
    }
  };

  // 参照の実測: 淡緑 / 焦茶 / タン / 赤茶 / オーカー / 薄茶
  it.each([
    [512, 512, 1],
    [512, 512, 2],
    [256, 1024, 1],
    [1024, 256, 1],
  ])("%i×%i ×%i: 面積比が実測に近く、全色が残る", (w, h, scale) => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0, 0, 0, 0];
      for (const v of generate("mitchell53", w, h, seed, scale).index) n[v]++;
      [0.05, 0.07, 0.1, 0.3, 0.32, 0.17].forEach((want, c) => {
        const got = n[c] / (w * h);
        expect(Math.abs(got - want), `seed ${seed} 色 ${c}`).toBeLessThan(0.07);
        expect(got, `seed ${seed} 色 ${c}`).toBeGreaterThan(0.015);
      });
    }
  });

  // 地の細線は色の境にだけ出る。両側が同じ色の線は、塊の中に浮いた針金に見える
  it("塊の中に地の細線が浮かない", () => {
    const stray = () => {
      let n = 0;
      for (const seed of SEEDS) {
        const { index } = generate("mitchell53", 512, 512, seed, 1);
        index.forEach((v, i) => {
          const x = i % 512;
          if (v === 0 && x > 3 && x < 508 && index[i - 4] > 2 && index[i - 4] === index[i + 4]) n++;
        });
      }
      return n;
    };
    const now = stray();
    const lined = withMarks((m) => ({ ...m, halo: 3 }), stray);
    // 後刷りの塊が、先に刷った塊の線を片側だけ隠す所には残る
    expect(now).toBeLessThan(lined * 0.7);
    // 線そのものが消えていないこと
    const none = withMarks((m) => ({ ...m, halo: 0 }), stray);
    expect(now).toBeGreaterThan(none * 2);
  });

  it("frill が、縁に鋭く切れ込む弧を並べる", () => {
    // 切れ込みの底: 半径 9px の円周のうち、自分と違う色が 1/3 に満たない縁の画素 (面積の大きい 3 色で数える)
    const cusps = () => {
      let [sharp, edge] = [0, 0];
      for (const seed of SEEDS) {
        const { index: m } = generate("mitchell53", 512, 512, seed, 1);
        for (let y = 9; y < 502; y++)
          for (let x = 9; x < 502; x++) {
            const v = m[y * 512 + x];
            if (v < 3 || (v === m[y * 512 + x + 1] && v === m[(y + 1) * 512 + x])) continue;
            edge++;
            let other = 0;
            for (let k = 0; k < 24; k++) {
              const a = (k * Math.PI) / 12;
              const at = (y + Math.round(9 * Math.sin(a))) * 512 + x + Math.round(9 * Math.cos(a));
              if (m[at] !== v) other++;
            }
            if (other < 8) sharp++;
          }
      }
      return sharp / edge;
    };
    const off = withMarks((m) => ({ ...m, frill: undefined }), cusps);
    expect(cusps()).toBeGreaterThan(off * 1.3);
  });
});

describe("m64pt (縦に引いた平筆と、重なりの色)", () => {
  type Mark = { color: number; draw?: { ink: string }[] };
  const P = PRESETS.m64pt;
  const SEEDS = [1234, 777, 211025];
  const inkOf = (k: PresetKey) =>
    (PRESETS[k].marks as Mark[]).flatMap((M) => M.draw?.map((D) => D.ink) ?? []);
  /** 一部の設定だけを変えて生成する */
  const gen = (seed: number, scale: number, patch: object = {}) => {
    PRESETS.m64pt = { ...P, ...patch };
    try {
      return generate("m64pt", 384, 384, seed, scale).index;
    } finally {
      PRESETS.m64pt = P;
    }
  };
  const marks = P.marks as Mark[];

  it("broom を使うのは m64pt だけ", () => {
    expect(keys.filter((k) => inkOf(k).includes("broom"))).toEqual(["m64pt"]);
  });

  it("ダークブラウンは、赤褐色と緑の両方が刷られた画素だけに出る", () => {
    for (const seed of SEEDS) {
      const got = gen(seed, 1, { minFrag: 0 });
      // 版の形は番号ごとの乱数で決まるので、もう一方の版の色を地色に変えても動かない
      const only = (color: number) =>
        gen(seed, 1, {
          minFrag: 0,
          overprint: undefined,
          marks: marks.map((M) => (M.color === color ? M : { ...M, draw: [], cover: undefined })),
        });
      const red = only(1);
      const green = only(2);
      const bad = got.findIndex((v, i) => v !== (red[i] ? 1 : 0) + (green[i] ? 2 : 0));
      expect(bad, `seed ${seed}`).toBe(-1);
    }
  });

  // 参照の実測: 地 0.31 / 赤褐色 0.19 / 緑 0.24 / 重なり 0.26。重なりの広さは 2 版の位置で振れるので、
  // 版ごとの面積 (重なりを含む) を合わせ、4 色がどれも残ることを見る
  it.each([0.4, 0.7, 1, 2, 5])("×%s: 版ごとの面積が実測に近く、4 色とも残る", (scale) => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0, 0];
      const index = gen(seed, scale);
      for (const v of index) n[v] += 1 / index.length;
      expect(Math.abs(n[1] + n[3] - 0.45), `seed ${seed} 赤褐色`).toBeLessThan(0.05);
      expect(Math.abs(n[2] + n[3] - 0.5), `seed ${seed} 緑`).toBeLessThan(0.05);
      for (const v of n) expect(v, `seed ${seed}`).toBeGreaterThan(0.05);
    }
  });

  // 毛先の指・離れた短い線・面の中の抜けが無くなると、滑らかな帯だけの別の図案に見える
  it("引き終わりが割れて、輪郭が細かく入り組む", () => {
    const edges = (index: Uint8Array) =>
      index.reduce((n, v, i) => (v === index[i + 1] ? n : n + 1), 0);
    const smooth = marks.map((M) => ({
      ...M,
      draw: M.draw?.map((D) => ({ ...D, fray: [0, 0], dash: 0, fringe: 0, slit: 0 })),
    }));
    for (const seed of SEEDS) {
      const ratio = edges(gen(seed, 1)) / edges(gen(seed, 1, { marks: smooth }));
      expect(ratio, `seed ${seed}`).toBeGreaterThan(1.4);
    }
  });

  it("縦の図案: 縦の境目が横の境目の 1.4 倍以上ある", () => {
    for (const seed of SEEDS) {
      const index = gen(seed, 1);
      let v = 0;
      let h = 0;
      for (let y = 0; y < 383; y++)
        for (let x = 0; x < 383; x++) {
          const i = y * 384 + x;
          if (index[i] !== index[i + 1]) v++;
          if (index[i] !== index[i + 384]) h++;
        }
      expect(v / h, `seed ${seed}`).toBeGreaterThan(1.4);
    }
  });
});

describe("taz90 (縦の鋸歯)", () => {
  const SEEDS = [1234, 777, 211025];
  type Mark = { saw?: unknown };
  const marks = (k: PresetKey) => (PRESETS[k].marks ?? []) as Mark[];
  const without = (w: number, seed: number) => {
    const P = PRESETS.taz90;
    PRESETS.taz90 = { ...P, marks: marks("taz90").map((m) => ({ ...m, saw: undefined })) };
    try {
      return generate("taz90", w, w, seed, 1).index;
    } finally {
      PRESETS.taz90 = P;
    }
  };
  // 色 c の縁のうち、上下 (dir) に面した長さと、左右に面した長さの比。縦の歯が並ぶと左右に面した縁だけが増える
  const sides = (index: Uint8Array, w: number, c: number) => {
    let flat = 0;
    let upright = 0;
    for (let y = 1; y < w - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        if (index[y * w + x] !== c) continue;
        for (const d of [-1, 1]) {
          if (index[(y + d) * w + x] !== c) flat++;
          if (index[y * w + x + d] !== c) upright++;
        }
      }
    return upright / flat;
  };

  it("saw を使うのは TAZ 90 の図案だけ", () => {
    expect(keys.filter((k) => marks(k).some((m) => m.saw))).toEqual(["taz90", "taz07", "mut16"]);
  });
  // 継ぎ目をまたぐ歯は全体の 0.1% ほどの画素しか動かさず、絵の統計では壊れても気づけない
  it("歯の長さは、タイルのときだけ横 nx 本・縦 ny 区画で繰り返す", () => {
    const [nx, ny] = [7, 3];
    const at = [-0.4, 0.5, 2.3, 6.9].flatMap((t) => [0.2, 1.6, 2.7].map((v) => [t, v]));
    const wrapped = sawTooth([3, 32], nx, ny, 1234, true);
    const open = sawTooth([3, 32], nx, ny, 1234, false);
    for (const [t, v] of at) {
      expect(wrapped(t + nx, v)).toBeCloseTo(wrapped(t, v), 9);
      expect(wrapped(t, v + ny)).toBeCloseTo(wrapped(t, v), 9);
    }
    expect(at.some(([t, v]) => Math.abs(open(t + nx, v) - open(t, v)) > 1)).toBe(true);
    // 先端が最も長く、歯の間では 0 に戻る
    expect(wrapped(2.5, 1)).toBeGreaterThan(3);
    expect(wrapped(2, 1)).toBe(0);
  });
  it("TAZ 07 と MUT 16 は形が同じで、色だけが違う", () => {
    const a = generate("taz90", 256, 256, 777, 1).index;
    for (const k of ["taz07", "mut16"] as const) {
      expect(generate(k, 256, 256, 777, 1).index).toEqual(a);
      expect(PRESETS[k].colors).not.toEqual(PRESETS.taz90.colors);
    }
  });
  it("茶と濃紺の縁に縦の歯が並び、塊そのものは変わらない", () => {
    for (const seed of SEEDS) {
      const on = generate("taz90", 512, 512, seed, 1).index;
      const off = without(512, seed);
      for (const c of [1, 2]) {
        const gain = sides(on, 512, c) / sides(off, 512, c);
        expect(gain, `seed ${seed} 色 ${c}`).toBeGreaterThan(1.2);
        expect(gain, `seed ${seed} 色 ${c}`).toBeLessThan(1.9);
      }
      const changed = on.reduce((s, v, i) => s + (v === off[i] ? 0 : 1), 0) / on.length;
      expect(changed).toBeGreaterThan(0.015);
      expect(changed).toBeLessThan(0.07);
      // 最上層の緑には歯を付けない
      expect(Math.abs(sides(on, 512, 3) / sides(off, 512, 3) - 1)).toBeLessThan(0.08);
    }
  });
  // 参照 (TAZ 90 の布) の実測: タン 0.29 / 茶 0.23 / 濃紺 0.25 / 緑 0.23
  it.each([
    [512, 512, 0.7, 0.05],
    [512, 512, 1, 0.05],
    [512, 512, 2, 0.05],
    [256, 1024, 1, 0.08],
    [1024, 256, 1, 0.08],
  ])("%s×%s ×%s: 面積比が実測に近い", (w, h, scale, tol) => {
    for (const seed of SEEDS) {
      const { index } = generate("taz90", w, h, seed, scale);
      const n = [0, 0, 0, 0];
      for (const v of index) n[v]++;
      [0.29, 0.23, 0.25, 0.23].forEach((want, c) => {
        expect(Math.abs(n[c] / index.length - want), `seed ${seed} 色 ${c}`).toBeLessThan(tol);
      });
    }
  });
  it("progress の有無で index が変わらない", () => {
    for (const w of [512, 768]) {
      const a = generate("taz90", w, w, 777, 1).index;
      expect(generate("taz90", w, w, 777, 1, { progress: () => {} }).index).toEqual(a);
    }
  });
});

describe("daguet (太い横縞)", () => {
  const SEEDS = [1234, 777, 211025];
  const D = PRESETS.daguet;
  const marks = D.marks as { color: number; draw: Record<string, unknown>[] }[];
  const measure = (preset: typeof D, w: number, h: number, seed: number, scale: number) => {
    const { index } = genLayered(w, h, seed, scale, preset);
    const area = [0, 0, 0];
    let level = 0; // 上下に色が変わる所 (水平な境目)
    let upright = 0; // 左右に色が変わる所 (垂直な境目)
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w - 1; x++) {
        const c = index[y * w + x];
        area[c]++;
        if (c !== index[(y + 1) * w + x]) level++;
        if (c !== index[y * w + x + 1]) upright++;
      }
    return { index, area: area.map((n) => n / ((w - 1) * (h - 1))), level: level / upright };
  };

  // 参照の図の実測: 明るいベージュ 0.56 / 暗いベージュ 0.18 / 茶 0.26
  it.each([
    [384, 384, 0.7, 0.1],
    [384, 384, 1, 0.08],
    [384, 384, 2, 0.05],
    [256, 1024, 1, 0.08],
    [1024, 256, 1, 0.08],
  ])("%s×%s ×%s: 面積比が実測に近い", (w, h, scale, tol) => {
    for (const seed of SEEDS) {
      const { area } = measure(D, w, h, seed, scale);
      [0.56, 0.18, 0.26].forEach((want, c) => {
        expect(Math.abs(area[c] - want), `seed ${seed} 色 ${c}`).toBeLessThan(tol);
      });
    }
  });
  it("横縞になる: 水平な境目が垂直な境目の約 1.9 倍。傾きを抑えないと崩れる", () => {
    const loose = {
      ...D,
      marks: marks.map((m) => ({
        ...m,
        draw: m.draw.map((d) => ({ ...d, slope: [-1.2, 1.2], angle: [-1.5, 1.5] })),
      })),
    };
    for (const seed of SEEDS) {
      const { level } = measure(D, 384, 384, seed, 1.5);
      expect(level, `seed ${seed}`).toBeGreaterThan(1.6);
      expect(level, `seed ${seed}`).toBeLessThan(2.3);
      expect(measure(loose, 384, 384, seed, 1.5).level, `seed ${seed}`).toBeLessThan(1.4);
    }
  });
  it("茶の帯が暗いベージュに寄り添う (beside を外すと離れる)", () => {
    const apart = {
      ...D,
      marks: marks.map((m) => ({ ...m, draw: m.draw.map((d) => ({ ...d, beside: undefined })) })),
    };
    // 茶の画素から上下左右 2px 先が別の色になる所のうち、暗いベージュの割合
    const touching = (preset: typeof D) => {
      let [beige, all] = [0, 0];
      for (const seed of SEEDS) {
        const { index } = measure(preset, 512, 512, seed, 1);
        for (let y = 2; y < 510; y++)
          for (let x = 2; x < 510; x++) {
            const i = y * 512 + x;
            if (index[i] !== 2) continue;
            for (const j of [i - 2, i + 2, i - 1024, i + 1024]) {
              if (index[j] === 2) continue;
              all++;
              if (index[j] === 1) beige++;
            }
          }
      }
      return beige / all;
    };
    expect(touching(D)).toBeGreaterThan(0.22);
    expect(touching(apart)).toBeLessThan(0.18);
  });
  it("帯の縁に、地色の短い抜きが食い込む", () => {
    // 抜きの版だけを、面積 0 まで細らせて消す (版の数を変えると乱数の種がずれる)
    const solid = { ...D, marks: marks.map((m) => (m.color ? m : { ...m, cover: 0.0001 })) };
    for (const seed of SEEDS) {
      const on = measure(D, 384, 384, seed, 1).index;
      const off = measure(solid, 384, 384, seed, 1).index;
      let cut = 0;
      on.forEach((c, i) => {
        if (c === 0 && off[i] > 0) cut++;
      });
      expect(cut / on.length, `seed ${seed}`).toBeGreaterThan(0.008);
      expect(cut / on.length, `seed ${seed}`).toBeLessThan(0.07);
    }
  });
});

describe("wineleaf53 (切れ込みと葉脈のある葉)", () => {
  const SEEDS = [1234, 777, 211025];
  type Mark = {
    color: number;
    vein?: { color: number };
    hair?: boolean;
    draw: Record<string, unknown>[];
  };
  const marks = PRESETS.wineleaf53.marks as Mark[];
  const gen = (w: number, seed: number, scale: number, over: Partial<Preset> = {}) => {
    const P = PRESETS.wineleaf53;
    PRESETS.wineleaf53 = { ...P, ...over };
    try {
      return generate("wineleaf53", w, w, seed, scale).index;
    } finally {
      PRESETS.wineleaf53 = P;
    }
  };
  /** 画素の集まりを、つながり (8 近傍、タイル) ごとの大きさに分け、その中央値を返す */
  const medianSize = (left: Set<number>, w: number) => {
    const sizes: number[] = [];
    for (const start of left) {
      const todo = [start];
      left.delete(start);
      let n = 0;
      for (let p = todo.pop(); p !== undefined; p = todo.pop()) {
        n++;
        for (let k = 0; k < 9; k++) {
          const x = ((p % w) + (k % 3) - 1 + w) % w;
          const y = (Math.floor(p / w) + Math.floor(k / 3) - 1 + w) % w;
          if (left.delete(y * w + x)) todo.push(y * w + x);
        }
      }
      sizes.push(n);
    }
    return sizes.sort((a, b) => a - b)[sizes.length >> 1];
  };
  // 葉脈の面積と、つながりの大きさ (下の葉の色へ差し替えた絵との差)
  const veins = (seed: number, scale: number) => {
    const w = 512;
    const on = gen(w, seed, scale);
    const off = gen(w, seed, scale, { marks: marks.map((m) => ({ ...m, vein: undefined })) });
    const left = new Set<number>();
    let wrong = 0;
    on.forEach((v, i) => {
      if (v === off[i]) return;
      left.add(i);
      if (!marks.some((m) => m.vein?.color === v && m.color === off[i])) wrong++;
    });
    expect(wrong, `seed ${seed}: 葉の色に合わない葉脈`).toBe(0);
    const area = left.size / on.length;
    return { area, median: medianSize(left, w) };
  };

  it("resize を使うのは mkk38 と wineleaf53 だけ", () => {
    const uses = keys.filter((k) =>
      ((PRESETS[k].marks ?? []) as { resize?: number[] }[]).some((m) => m.resize),
    );
    expect(uses).toEqual(["mkk38", "wineleaf53"]);
  });

  it("葉脈と小枝の指定を使うのは wineleaf53 だけ", () => {
    const uses = keys.filter((k) =>
      ((PRESETS[k].marks ?? []) as Mark[]).some((m) => m.vein || m.hair),
    );
    expect(uses).toEqual(["wineleaf53"]);
  });

  // 半径の下限を外すと、高スケールの葉脈は切れ切れになるか消える
  it.each([
    [1, 0.01, 0.022, 120],
    [5, 0.018, 0.035, 14],
    [10, 0.03, 0.07, 8],
  ])("×%s: 葉脈は葉の色ごとに決まった色で、途切れずに見える", (scale, lo, hi, len) => {
    for (const seed of scale > 5 ? [777] : SEEDS) {
      const { area, median } = veins(seed, scale);
      expect(area, `seed ${seed}`).toBeGreaterThan(lo);
      expect(area, `seed ${seed}`).toBeLessThan(hi);
      expect(median, `seed ${seed}`).toBeGreaterThan(len);
    }
  });

  // hair (太さの下限と、細らせないこと) のどちらを外しても、面積は 0.6%、つながりは 3〜4 画素まで減る
  it("×10 でも小枝が途切れない", () => {
    const index = gen(512, 777, 10, { marks: marks.map((m) => ({ ...m, vein: undefined })) });
    const twig = new Set<number>();
    index.forEach((v, i) => {
      if (v === 5) twig.add(i);
    });
    expect(twig.size / index.length).toBeGreaterThan(0.025);
    expect(twig.size / index.length).toBeLessThan(0.07);
    expect(medianSize(twig, 512)).toBeGreaterThan(9);
  });

  // 色の同じ葉の版を 2 つ重ね、葉脈は下の版にだけ別の色で付ける
  it("後に刷る葉は、色が同じでも下の葉脈を隠す", () => {
    const plain = { ...marks[1], avoid: undefined, vein: undefined };
    const none = { ...plain, draw: [], cover: undefined, resize: undefined };
    const under = { ...plain, vein: { ...marks[1].vein, color: 4 } };
    for (const seed of [1234, 777]) {
      const on = gen(384, seed, 1, { marks: [under, plain] });
      const top = gen(384, seed, 1, { marks: [none, plain] });
      let shown = 0;
      let leaked = 0;
      on.forEach((v, i) => {
        if (v !== 4) return;
        shown++;
        if (top[i] === 1) leaked++;
      });
      expect(shown, `seed ${seed}`).toBeGreaterThan(200);
      expect(leaked, `seed ${seed}`).toBe(0);
    }
  });

  // 葉を 1 枚だけ刷り、凸包に対する面積 (切れ込みが深いほど小さい) と、縁の細かい凹凸の量を測る
  const leaf = (seed: number) => {
    const w = 512;
    const m = {
      ...marks[1],
      vein: undefined,
      avoid: undefined,
      cover: undefined,
      resize: undefined,
      draw: [{ ...marks[1].draw[0], n: 1 }],
    };
    const px = gen(w, seed, 1, { marks: [m] });
    const range = Array.from({ length: w }, (_, i) => i);
    const y0 = range.findIndex((y) => range.every((x) => !px[y * w + x]));
    const x0 = range.findIndex((x) => range.every((y) => !px[y * w + x]));
    const on = (x: number, y: number) => px[((y + y0) % w) * w + ((x + x0) % w)] > 0;
    const pts: [number, number][] = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < w; y++) if (on(x, y)) pts.push([x, y]);
    const half = (list: [number, number][]) => {
      const h: [number, number][] = [];
      for (const q of list) {
        for (; h.length > 1; h.pop()) {
          const [a, b] = h.slice(-2);
          if ((b[0] - a[0]) * (q[1] - a[1]) > (b[1] - a[1]) * (q[0] - a[0])) break;
        }
        h.push(q);
      }
      return h.slice(0, -1);
    };
    const hull = [...half(pts), ...half([...pts].reverse())];
    const size = hull.reduce((s, a, i) => {
      const b = hull[(i + 1) % hull.length];
      return s + (a[0] * b[1] - a[1] * b[0]) / 2;
    }, 0);
    // 半径 4px の円の中の多数決と食い違う画素。滑らかな縁ではほとんど出ない
    let rough = 0;
    for (let y = 4; y < w - 4; y++)
      for (let x = 4; x < w - 4; x++) {
        let n = 0;
        let all = 0;
        for (let j = -4; j <= 4; j++)
          for (let i = -4; i <= 4; i++)
            if (i * i + j * j <= 16) {
              all++;
              if (on(x + i, y + j)) n++;
            }
        if (n * 2 > all !== on(x, y)) rough++;
      }
    return { solid: pts.length / size, rough: (rough / pts.length) * 1000 };
  };
  it("葉には深い切れ込みがあり、縁に歯が並ぶ", () => {
    const all = Array.from({ length: 8 }, (_, s) => leaf(s + 1));
    const mean = (k: "solid" | "rough") => all.reduce((s, v) => s + v[k], 0) / all.length;
    expect(mean("solid")).toBeGreaterThan(0.7);
    expect(mean("solid")).toBeLessThan(0.84);
    expect(mean("rough")).toBeGreaterThan(18);
    expect(mean("rough")).toBeLessThan(32);
  });

  // 参照の実測: 地 0.28 / オリーブ 0.27 / 青緑 0.25 / 茶 0.14 / オレンジ 0.04 / 赤茶 0.02
  it.each([0.7, 1, 2])("×%s: 面積比が実測に近く、6 色とも残る", (scale) => {
    for (const seed of SEEDS) {
      const index = gen(512, seed, scale);
      const n = [0, 0, 0, 0, 0, 0];
      for (const v of index) n[v] += 1 / index.length;
      [0.28, 0.27, 0.25, 0.14, 0.04, 0.02].forEach((want, c) => {
        expect(Math.abs(n[c] - want), `seed ${seed} 色 ${c}`).toBeLessThan(c < 4 ? 0.07 : 0.025);
        expect(n[c], `seed ${seed} 色 ${c}`).toBeGreaterThan(want / 4);
      });
    }
  });
});
