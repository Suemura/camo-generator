// 成長系 (genGrowth) の層オプション。既定では無効で、有効にしたプリセットにだけ効くことを固定する。
//   rim         — 別の版から指定セル離す (花崗岩デジタルのベージュは地にしか接さない)
//   fray        — 塊の内部を保ったまま縁だけを角片に崩す (M-MDU-10)
//   sizeByWidth — 塊の大きさを幅基準にし、縦横比を変えても粒度と面積比を保つ
import { describe, expect, it } from "vitest";
import { type GenResult, generate, genGrowth, PRESETS, type PresetKey } from "../src/core/camo.js";

const P = PRESETS.rok_granite;
type Layer = { rim?: number };
const layersOf = (key: PresetKey) => (PRESETS[key].layers ?? []) as Layer[];
const GROUND = 0;
const BEIGE = 1;

function stats(res: GenResult) {
  if (!res.grid) throw new Error("grid が無い");
  const { gw, gh, cellColor: g } = res.grid;
  const nbrs = (i: number) => {
    const x = i % gw;
    const y = Math.floor(i / gw);
    return [
      y * gw + ((x + 1) % gw),
      ((y + 1) % gh) * gw + x,
      y * gw + ((x + gw - 1) % gw),
      ((y + gh - 1) % gh) * gw + x,
    ];
  };
  const area = new Array<number>(P.colors.length).fill(0);
  const seen = new Uint8Array(g.length);
  let clusters = 0;
  let singles = 0;
  let edges = 0;
  let edgesOnGround = 0;
  for (let i = 0; i < g.length; i++) {
    area[g[i]]++;
    if (g[i] === BEIGE) {
      for (const j of nbrs(i)) {
        if (g[j] === BEIGE) continue;
        edges++;
        if (g[j] === GROUND) edgesOnGround++;
      }
    }
    if (seen[i] || g[i] === GROUND) continue;
    // 地以外の連結成分を数える (トーラス上の 4 近傍)
    const stack = [i];
    seen[i] = 1;
    let size = 0;
    for (let c = stack.pop(); c !== undefined; c = stack.pop()) {
      size++;
      for (const j of nbrs(c)) {
        if (seen[j] || g[j] !== g[i]) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    clusters++;
    if (size === 1) singles++;
  }
  return {
    area: area.map((n) => n / g.length),
    singles: singles / clusters,
    beigeOnGround: edgesOnGround / edges,
  };
}

const maxAreaDiff = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const SEEDS = [1234, 777, 211025];

describe("genGrowth の rim", () => {
  it("rim を持つのは rok_granite だけ", () => {
    const withRim = (Object.keys(PRESETS) as PresetKey[]).filter((k) =>
      layersOf(k).some((l) => l.rim),
    );
    expect(withRim).toEqual(["rok_granite"]);
  });
  it("ベージュの境界の 9 割以上が地になり、rim を外すと下回る", () => {
    const noRim = { ...P, layers: layersOf("rok_granite").map((l) => ({ ...l, rim: undefined })) };
    for (const seed of SEEDS) {
      expect(stats(genGrowth(512, 512, seed, 1, P)).beigeOnGround).toBeGreaterThan(0.9);
      expect(stats(genGrowth(512, 512, seed, 1, noRim)).beigeOnGround).toBeLessThan(0.9);
    }
  });
  it("rim: 0 は指定なしと同じ出力", () => {
    const base = PRESETS.marpat;
    const zero = { ...base, layers: layersOf("marpat").map((l) => ({ ...l, rim: 0 })) };
    expect(genGrowth(256, 256, 1234, 1, zero).index).toEqual(
      generate("marpat", 256, 256, 1234, 1).index,
    );
  });
});

describe("genGrowth の sizeByWidth", () => {
  it("有効なのは rok_granite 以降に足したプリセットだけ (以前のものは共有 URL の絵が変わるので無効のまま)", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].sizeByWidth);
    expect(on).toEqual(["rok_granite", "m10rs"]);
  });
  it("正方形では有効・無効の出力が同じ", () => {
    for (const key of ["marpat", "rok_granite"] as const) {
      const on = genGrowth(512, 512, 1234, 1, { ...PRESETS[key], sizeByWidth: true });
      const off = genGrowth(512, 512, 1234, 1, { ...PRESETS[key], sizeByWidth: false });
      expect(on.index).toEqual(off.index);
    }
  });
  it("縦横比を変えても 1 セルの粒の割合と面積比が保たれる", () => {
    for (const seed of SEEDS) {
      const sq = stats(generate("rok_granite", 512, 512, seed, 1));
      for (const [w, h] of [
        [512, 2048],
        [1080, 1920],
        [2480, 3508],
        [2048, 512],
      ]) {
        const s = stats(generate("rok_granite", w, h, seed, 1));
        expect(Math.abs(s.singles - sq.singles)).toBeLessThan(0.1);
        expect(maxAreaDiff(s.area, sq.area)).toBeLessThan(0.02);
      }
    }
  });
  it("縦長・高スケールでも試行上限で面積比が崩れない", () => {
    for (const seed of SEEDS) {
      const sq = stats(generate("rok_granite", 512, 512, seed, 1));
      for (const [h, scale] of [
        [1536, 8],
        [4096, 10],
      ]) {
        const s = stats(generate("rok_granite", 512, h, seed, scale));
        expect(maxAreaDiff(s.area, sq.area)).toBeLessThan(0.02);
      }
    }
  });
});

describe("genGrowth の fray", () => {
  const M = PRESETS.m10rs;
  type FrayLayer = { color: number; fray?: Record<string, unknown> };
  const layers = M.layers as FrayLayer[];
  const BLACK = 4;
  const run = (P: typeof M, seed: number, opt = {}) => genGrowth(512, 512, seed, 1, P, opt);
  // 黒の面積のうち、最大の 4 近傍成分から離れた小片 (30 セル未満) の個数
  const chips = (res: GenResult) => {
    if (!res.grid) throw new Error("grid が無い");
    const { gw, gh, cellColor: g } = res.grid;
    const seen = new Uint8Array(g.length);
    let n = 0;
    for (let i = 0; i < g.length; i++) {
      if (seen[i] || g[i] !== BLACK) continue;
      const stack = [i];
      seen[i] = 1;
      let size = 0;
      for (let c = stack.pop(); c !== undefined; c = stack.pop()) {
        size++;
        const x = c % gw;
        const y = Math.floor(c / gw);
        for (const j of [
          y * gw + ((x + 1) % gw),
          y * gw + ((x + gw - 1) % gw),
          ((y + 1) % gh) * gw + x,
          ((y + gh - 1) % gh) * gw + x,
        ]) {
          if (seen[j] || g[j] !== BLACK) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      if (size < 30) n++;
    }
    return n;
  };

  it("fray を持つのは m10rs だけ", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].kind === "growth" && (PRESETS[k].layers as FrayLayer[]).some((l) => l.fray),
    );
    expect(on).toEqual(["m10rs"]);
  });
  it("塊から離れた角片が増え、面積は大きく変わらない", () => {
    // 最後の層だけを切り替えるので、それより前の層は同じ出力になる
    const off = {
      ...M,
      layers: layers.map((l, i) => (i === layers.length - 1 ? { ...l, fray: undefined } : l)),
    };
    for (const seed of SEEDS) {
      const a = run(M, seed);
      const b = run(off, seed);
      expect(chips(a)).toBeGreaterThan(chips(b) + 10);
      expect(Math.abs(stats(a).area[BLACK] - stats(b).area[BLACK])).toBeLessThan(0.05);
    }
  });
  it("量を 0 にすると fray 無しと同じ出力", () => {
    const zero = { ...M, layers: layers.map((l) => ({ ...l, fray: { out: 0, in: 0 } })) };
    const none = { ...M, layers: layers.map((l) => ({ ...l, fray: undefined })) };
    expect(run(zero, 1234).index).toEqual(run(none, 1234).index);
  });
  it("プレビュー (768px) と書き出し (1024px) でセル格子が一致する", () => {
    const small = generate("m10rs", 768, 768, 1234, 1).grid;
    const large = generate("m10rs", 1024, 1024, 1234, 1).grid;
    expect(small?.cellColor).toEqual(large?.cellColor);
  });
  it("非タイル生成でも決定的に動く", () => {
    const opt = { tileable: false };
    expect(run(M, 777, opt).index).toEqual(run(M, 777, opt).index);
  });
});
