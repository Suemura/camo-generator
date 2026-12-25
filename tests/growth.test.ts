// 成長系 (genGrowth) の層オプション。既定では無効で、有効にしたプリセットにだけ効くことを固定する。
//   rim         — 別の版から指定セル離す (花崗岩デジタルのベージュは地にしか接さない)
//   sizeByWidth — 塊の大きさを幅基準にし、縦横比を変えても粒度と面積比を保つ
//   flow        — 塊を flowField の向きへ伸ばす (TTsMKK の斜めの流れ)
import { describe, expect, it } from "vitest";
import {
  flowField,
  type GenResult,
  generate,
  genGrowth,
  PRESETS,
  type PresetKey,
} from "../src/core/camo.js";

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
  it("有効なのは rok_granite と ttsmkk44 だけ (先にあったプリセットは共有 URL の絵が変わるので無効のまま)", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].sizeByWidth);
    expect(on).toEqual(["rok_granite", "ttsmkk44"]);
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

describe("genGrowth の flow", () => {
  type FlowOpt = { flow?: number; elongX?: number; elongY?: number };
  const T = PRESETS.ttsmkk44;
  /** 1 色だけを育て、右上がりの対角と右下がりの対角で自己相関を比べる (正 = 右上がりに流れる) */
  const slant = (opt: FlowOpt, flowField?: object) => {
    const layer = { color: 1, ratio: 0.4, eat: [0], min: 0.01, max: 0.03, compact: 0.8, ...opt };
    let diff = 0;
    for (const seed of SEEDS) {
      const { grid } = genGrowth(512, 512, seed, 1, { ...T, flowField, layers: [layer] });
      if (!grid) throw new Error("grid が無い");
      const { gw, gh, cellColor: g } = grid;
      const D = 6;
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          if (!g[y * gw + x]) continue;
          const nx = (x + D) % gw;
          diff += g[((y - D + gh) % gh) * gw + nx] - g[((y + D) % gh) * gw + nx];
        }
      }
    }
    // 1 色の面積で割って比率にする
    return diff / (512 / 6) ** 2 / 0.4 / SEEDS.length;
  };
  it("flow を持つのは ttsmkk44 だけ", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].flowField || (layersOf(k) as FlowOpt[]).some((l) => l.flow),
    );
    expect(on).toEqual(["ttsmkk44"]);
  });
  it("指定した角度に流れ、角度の符号で向きが反転する", () => {
    expect(slant({ flow: 4 }, { angle: Math.PI / 4 })).toBeGreaterThan(0.2);
    expect(slant({ flow: 4 }, { angle: -Math.PI / 4 })).toBeLessThan(-0.2);
  });
  // 格子が 1 マスの軸は周期ノイズが定数になり、向きが場所で変わらない。scale の下限と極端な縦横比で起きる
  it.each([
    [85, 85, 0.4],
    [85, 21, 1],
    [87, 49, 0.7],
    [21, 85, 0.4],
    [85, 85, 1],
  ])("sway の向きは縦横どちらにも変わり、継ぎ目で飛ばない (%i×%i, scale %f)", (gw, gh, scale) => {
    const F = T.flowField as { angle: number; sway: number; waves: number };
    const range = (v: number[]) => Math.max(...v) - Math.min(...v);
    const xs = Array.from({ length: gw }, (_, x) => x);
    const ys = Array.from({ length: gh }, (_, y) => y);
    for (const seed of SEEDS) {
      const at = flowField(F, gw, gh, seed, scale);
      // 1 本の行・列は偶然そろうことがあるので、全体で最も変化する行・列を見る
      expect(Math.max(...ys.map((y) => range(xs.map((x) => at(x, y)))))).toBeGreaterThan(0.5);
      expect(Math.max(...xs.map((x) => range(ys.map((y) => at(x, y)))))).toBeGreaterThan(0.5);
      for (const y of ys) expect(at(gw, y)).toBeCloseTo(at(0, y), 10);
      for (const x of xs) expect(at(x, gh)).toBeCloseTo(at(x, 0), 10);
      for (const y of ys)
        for (const x of xs) expect(Math.abs(at(x, y))).toBeLessThanOrEqual(F.sway);
    }
  });
  it("flow: 0 は指定なしと同じ出力", () => {
    const base = PRESETS.marpat;
    const zero = { ...base, layers: layersOf("marpat").map((l) => ({ ...l, flow: 0 })) };
    expect(genGrowth(256, 256, 1234, 1, zero).index).toEqual(
      generate("marpat", 256, 256, 1234, 1).index,
    );
  });
  it("プレビューと書き出しの寸法で同じ絵になる", () => {
    const base = generate("ttsmkk44", 512, 512, 1234, 1).grid;
    for (const n of [768, 1024, 2048]) {
      const g = generate("ttsmkk44", n, n, 1234, 1).grid;
      expect([g?.gw, g?.gh]).toEqual([base?.gw, base?.gh]);
      expect(g?.cellColor).toEqual(base?.cellColor);
    }
  });
});
