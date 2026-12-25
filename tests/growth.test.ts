// 成長系 (genGrowth) の層オプション。既定では無効で、有効にしたプリセットにだけ効くことを固定する。
//   rim         — 別の版から指定セル離す (花崗岩デジタルのベージュは地にしか接さない)
//   fray        — 塊の内部を保ったまま縁だけを角片に崩す (M-MDU-10)
//   rough       — 成長の進みやすさにむらを付け、輪郭を入り組ませる (M-MDU-10)
//   sizeByWidth — 塊の大きさを幅基準にし、縦横比を変えても粒度と面積比を保つ
//   flow        — 塊を flowField の向きへ伸ばす (TTsMKK の斜めの流れ)
//   apart       — 先に刷った同じ色の塊から離す (WAVEPAT の平行な波筋)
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
  it("rim を持つのは rok_granite と jasdf_digital と m2008tr だけ", () => {
    const withRim = (Object.keys(PRESETS) as PresetKey[]).filter((k) =>
      layersOf(k).some((l) => l.rim),
    );
    expect(withRim).toEqual(["rok_granite", "jasdf_digital", "m2008tr"]);
  });
  it("ベージュの境界の 9 割以上が地になり、rim を外すと下回る", () => {
    const noRim = { ...P, layers: layersOf("rok_granite").map((l) => ({ ...l, rim: undefined })) };
    for (const seed of SEEDS) {
      expect(stats(genGrowth(512, 512, seed, 1, P)).beigeOnGround).toBeGreaterThan(0.9);
      expect(stats(genGrowth(512, 512, seed, 1, noRim)).beigeOnGround).toBeLessThan(0.9);
    }
  });
  it("空自デジタル迷彩の赤茶と黒褐色は互いに触れない", () => {
    for (const seed of SEEDS) {
      const { grid } = generate("jasdf_digital", 512, 512, seed, 1);
      if (!grid) throw new Error("grid が無い");
      const { gw, gh, cellColor: g } = grid;
      let touching = 0;
      for (let i = 0; i < g.length; i++) {
        const right = Math.floor(i / gw) * gw + ((i + 1) % gw);
        const down = (i + gw) % (gw * gh);
        for (const j of [right, down]) if (g[i] + g[j] === 7 && g[i] !== g[j]) touching++;
      }
      expect(touching).toBe(0);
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
    expect(on).toEqual([
      "rok_granite",
      "jasdf_digital",
      "m10rs",
      "ttsmkk44",
      "m2008tr",
      "wavepat",
      "cadpat_ar",
      "jmsdf_digital",
      "rmn_digital",
      "pcg_blue",
      "doreng_layar",
      "mm14_navy",
    ]);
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
  // 最後の層 (黒) の崩れだけを、間隔を画面より広げて 1 か所に減らす。それより前の層は同じ出力になる
  const calm = {
    ...M,
    layers: layers.map((l, i) =>
      i === layers.length - 1 ? { ...l, fray: { ...l.fray, gap: 300 } } : l,
    ),
  };

  it("fray / rough を持つのは m10rs・m2008tr・cadpat_ar と海洋の 4 種だけ", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) =>
        PRESETS[k].kind === "growth" && /"(fray|rough)":/.test(JSON.stringify(PRESETS[k].layers)),
    );
    expect(on).toEqual([
      "m10rs",
      "m2008tr",
      "cadpat_ar",
      "jmsdf_digital",
      "rmn_digital",
      "pcg_blue",
      "doreng_layar",
    ]);
  });
  it("崩れが途切れる長い縁が無く、面積は大きく変わらない", () => {
    for (const seed of SEEDS) {
      const a = run(M, seed);
      const b = run(calm, seed);
      if (!a.grid || !b.grid) throw new Error("grid が無い");
      const { gw, gh, cellColor: before } = b.grid;
      const after = a.grid.cellColor;
      const R = 10; // 間隔 5 + 角片 5 セル
      let edge = 0;
      let frayed = 0;
      for (let y = R; y < gh - R; y++) {
        for (let x = R; x < gw - R; x++) {
          const i = y * gw + x;
          if (before[i] !== BLACK) continue;
          if ([i - 1, i + 1, i - gw, i + gw].every((j) => before[j] === BLACK)) continue;
          edge++;
          let hit = false;
          for (let dy = -R; dy <= R && !hit; dy++) {
            for (let dx = -R; dx <= R && !hit; dx++) {
              const j = i + dy * gw + dx;
              hit = before[j] !== after[j];
            }
          }
          if (hit) frayed++;
        }
      }
      expect(frayed / edge).toBeGreaterThan(0.97);
      expect(Math.abs(stats(a).area[BLACK] - stats(b).area[BLACK])).toBeLessThan(0.05);
    }
  });
  it("rough の強さ 0 は指定なしと同じ出力", () => {
    const zero = { ...M, layers: layers.map((l) => ({ ...l, rough: { amp: 0, w: 46, h: 26 } })) };
    const none = { ...M, layers: layers.map((l) => ({ ...l, rough: undefined })) };
    expect(run(zero, 1234).index).toEqual(run(none, 1234).index);
  });
  it("アプリと同じ progress ありの経路で、プレビュー (768px) と書き出し (1024px) のセル格子が一致する", () => {
    const opt = { progress: () => {} };
    const small = generate("m10rs", 768, 768, 1234, 1, opt).grid;
    const large = generate("m10rs", 1024, 1024, 1234, 1, opt).grid;
    expect(small?.cellColor).toEqual(large?.cellColor);
  });
  it("非タイル生成では、画像の端まで続く塗りの切り口を縁とみなさない", () => {
    // gap 0 / 1 セルの切れ込みだけにすると、縁と判定されたセルがすべて地へ戻る
    const layer = { ...layers[0], fray: undefined };
    const fray = { gap: 0, size: 1, walk: 1, notch: 1 };
    const base = { ...M, growClean: false };
    let checked = 0;
    for (const seed of SEEDS) {
      const opt = { tileable: false };
      const before = run({ ...base, layers: [layer] }, seed, opt).grid;
      const after = run({ ...base, layers: [{ ...layer, fray }] }, seed, opt).grid;
      if (!before || !after) throw new Error("grid が無い");
      const { gw, gh, cellColor: g } = before;
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          if (x > 0 && x < gw - 1 && y > 0 && y < gh - 1) continue;
          const i = y * gw + x;
          const inner = [
            x > 0 ? i - 1 : i,
            x < gw - 1 ? i + 1 : i,
            y > 0 ? i - gw : i,
            y < gh - 1 ? i + gw : i,
          ];
          if (!inner.every((j) => g[j] === 1)) continue;
          checked++;
          expect(after.cellColor[i]).toBe(1);
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
  it("非タイル生成でも決定的に動く", () => {
    const opt = { tileable: false };
    expect(run(M, 777, opt).index).toEqual(run(M, 777, opt).index);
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
  it("flow を持つのは ttsmkk44 と m2008tr と wavepat だけ", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].flowField || (layersOf(k) as FlowOpt[]).some((l) => l.flow),
    );
    expect(on).toEqual(["ttsmkk44", "m2008tr", "wavepat"]);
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

describe("m2008tr (横に流れ、縁だけが崩れる 3 色)", () => {
  const [GREEN, KHAKI, BROWN] = [0, 1, 2];
  const measure = (seed: number, scale = 1) => {
    const { grid } = generate("m2008tr", 512, 512, seed, scale);
    if (!grid) throw new Error("grid が無い");
    const { gw, gh, cellColor: g } = grid;
    const area = [0, 0, 0];
    let across = 0; // 上下に隣り合う境目 (横に走る輪郭)
    let along = 0; // 左右に隣り合う境目 (縦に走る輪郭)
    let brown = 0;
    let brownOnKhaki = 0;
    let largest = 0;
    const seen = new Uint8Array(g.length);
    const right = (i: number) => i - (i % gw) + (((i % gw) + 1) % gw);
    const left = (i: number) => i - (i % gw) + (((i % gw) + gw - 1) % gw);
    const down = (i: number) => (i + gw) % (gw * gh);
    const up = (i: number) => (i + gw * (gh - 1)) % (gw * gh);
    for (let i = 0; i < g.length; i++) {
      area[g[i]]++;
      if (g[i] !== g[down(i)]) across++;
      if (g[i] !== g[right(i)]) along++;
      for (const j of [down(i), right(i)]) {
        if (g[i] === g[j] || (g[i] !== BROWN && g[j] !== BROWN)) continue;
        brown++;
        if (g[i] === KHAKI || g[j] === KHAKI) brownOnKhaki++;
      }
      if (seen[i] || g[i] !== KHAKI) continue;
      const stack = [i];
      seen[i] = 1;
      let size = 0;
      for (let c = stack.pop(); c !== undefined; c = stack.pop()) {
        size++;
        for (const j of [right(c), left(c), down(c), up(c)]) {
          if (seen[j] || g[j] !== KHAKI) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      largest = Math.max(largest, size);
    }
    return {
      area: area.map((n) => n / g.length),
      horizontal: across / along,
      brownOnKhaki: brownOnKhaki / brown,
      largestKhaki: largest / g.length,
      edge: (across + along) / g.length,
    };
  };
  it("面積比が、模様スケール 0.7〜2 で実物 2 枚の間に収まる", () => {
    for (const seed of SEEDS) {
      for (const scale of [0.7, 1, 1.5, 2]) {
        const { area } = measure(seed, scale);
        expect(area[GREEN]).toBeGreaterThan(0.4);
        expect(area[GREEN]).toBeLessThan(0.51);
        expect(area[KHAKI]).toBeGreaterThan(0.3);
        expect(area[KHAKI]).toBeLessThan(0.41);
        expect(Math.abs(area[BROWN] - 0.19)).toBeLessThan(0.02);
      }
    }
  });
  it("カーキの島はつながって 1 つの面にならない", () => {
    const seeds = [...SEEDS, 1, 2, 3, 4, 5];
    const mean = seeds.reduce((s, v) => s + measure(v).largestKhaki, 0) / seeds.length;
    expect(mean).toBeLessThan(0.25);
  });
  it("塊は横に流れ、赤褐色はカーキにほとんど触れない", () => {
    for (const seed of SEEDS) {
      const m = measure(seed);
      expect(m.horizontal).toBeGreaterThan(1.15);
      expect(m.brownOnKhaki).toBeLessThan(0.2);
    }
  });
  it("縁は細かく崩れる", () => {
    for (const seed of SEEDS) expect(measure(seed).edge).toBeGreaterThan(0.2);
  });
});

describe("WAVEPAT 風の波", () => {
  const V = PRESETS.wavepat;
  type WaveLayer = { color: number; flow?: number; apart?: number; max: number };
  const layers = V.layers as WaveLayer[];
  const field = V.flowField as { angle: number; sway: number; waves: number };
  const TAN = 3;
  /** 17 セル角の窓ごとに、ライトタンの縁の勾配 (構造テンソル) から流れの角度を測る (ラジアン、右上がりが正) */
  const directions = (P: typeof V, seed: number) => {
    const { grid } = genGrowth(512, 512, seed, 1, P);
    if (!grid) throw new Error("grid が無い");
    const { gw, gh, cellColor: g } = grid;
    const at = (x: number, y: number) => {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if (g[((y + dy + gh) % gh) * gw + ((x + dx + gw) % gw)] === TAN)
            n += (2 - Math.abs(dx)) * (2 - Math.abs(dy));
      return n;
    };
    const W = 17;
    const out: { x: number; y: number; angle: number }[] = [];
    for (let wy = 0; wy + W <= gh; wy += W) {
      for (let wx = 0; wx + W <= gw; wx += W) {
        let xx = 0;
        let yy = 0;
        let xy = 0;
        for (let y = wy; y < wy + W; y++) {
          for (let x = wx; x < wx + W; x++) {
            const dx = at(x + 1, y) - at(x - 1, y);
            const dy = at(x, y + 1) - at(x, y - 1);
            xx += dx * dx;
            yy += dy * dy;
            xy += dx * dy;
          }
        }
        // 向きの揃わない窓 (ライトタンがほとんど無いなど) は角度が決まらないので除く
        if (Math.hypot(xx - yy, 2 * xy) < 0.25 * (xx + yy) || xx + yy === 0) continue;
        const angle = -(0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2);
        out.push({ x: wx + W / 2, y: wy + W / 2, angle });
      }
    }
    return { out, gw, gh };
  };
  /** 向きの揃い (0 = ばらばら、1 = 全ての窓が同じ向き)。180 度の違いは同じ向きとみなす */
  const aligned = (a: number[]) =>
    Math.hypot(
      a.reduce((s, v) => s + Math.cos(2 * v), 0),
      a.reduce((s, v) => s + Math.sin(2 * v), 0),
    ) / a.length;
  const still = { ...V, flowField: { ...field, sway: 0 } };

  it("流れの向きは場所で変わり、その場所の flowField に沿う (向きを固定すると揃う)", () => {
    for (const seed of SEEDS) {
      const { out, gw, gh } = directions(V, seed);
      const at = flowField(field, gw, gh, seed, 1);
      expect(out.length).toBeGreaterThan(15);
      // 向きは窓ごとに散るが、その場所の flowField を引くと揃う
      expect(aligned(out.map((d) => d.angle))).toBeLessThan(0.87);
      expect(aligned(out.map((d) => d.angle - at(d.x, d.y)))).toBeGreaterThan(0.78);
      expect(aligned(directions(still, seed).out.map((d) => d.angle))).toBeGreaterThan(0.9);
    }
  });
  it("apart を持つのは wavepat だけ", () => {
    const on = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) =>
        PRESETS[k].kind === "growth" && (PRESETS[k].layers as WaveLayer[]).some((l) => l.apart),
    );
    expect(on).toEqual(["wavepat"]);
  });
  it.each([true, false])(
    "波筋どうしは接しない。apart を外すと接して太る (tileable: %s)",
    (tileable) => {
      const ripple = layers.find((l) => l.apart);
      if (!ripple) throw new Error("apart の層が無い");
      /** 筋の層だけを空の地に刷ったときの、最も大きい塊のセル数 */
      const largest = (apart: number | undefined, seed: number) => {
        const layer = { ...ripple, eat: [0], ratio: 0.2, apart };
        const { grid } = genGrowth(512, 512, seed, 1, { ...V, layers: [layer] }, { tileable });
        if (!grid) throw new Error("grid が無い");
        const { gw, gh, cellColor: g } = grid;
        const seen = new Uint8Array(g.length);
        let max = 0;
        for (let i = 0; i < g.length; i++) {
          if (!g[i] || seen[i]) continue;
          const stack = [i];
          seen[i] = 1;
          let size = 0;
          for (let c = stack.pop(); c !== undefined; c = stack.pop()) {
            size++;
            const x = c % gw;
            const y = Math.floor(c / gw);
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const nx = x + dx;
              const ny = y + dy;
              if (!tileable && (nx < 0 || nx >= gw || ny < 0 || ny >= gh)) continue;
              const j = ((ny + gh) % gh) * gw + ((nx + gw) % gw);
              if (seen[j] || !g[j]) continue;
              seen[j] = 1;
              stack.push(j);
            }
          }
          max = Math.max(max, size);
        }
        return { max, limit: Math.round(gw * gw * ripple.max) };
      };
      for (const seed of SEEDS) {
        const on = largest(ripple.apart, seed);
        expect(on.max).toBeLessThanOrEqual(on.limit);
        // 自分のセルまで避けると 1 セルで止まり、筋にならない
        expect(on.max).toBeGreaterThan(on.limit / 2);
        const off = largest(undefined, seed);
        expect(off.max).toBeGreaterThan(off.limit * 2);
      }
    },
  );
  it("apart: 0 は指定なしと同じ出力", () => {
    const zero = { ...PRESETS.ttsmkk44 };
    zero.layers = (zero.layers as WaveLayer[]).map((l) => ({ ...l, apart: 0 }));
    expect(genGrowth(256, 256, 1234, 1, zero).index).toEqual(
      generate("ttsmkk44", 256, 256, 1234, 1).index,
    );
  });
});

describe("cadpat_ar (広い 2 色の面と、離れた暗い小片)", () => {
  const A = PRESETS.cadpat_ar;
  const layers = A.layers as Record<string, unknown>[];
  const [, MAUVE, DARK] = [0, 1, 2];
  /** 面積比、色ごとの最大の塊 (面積比)、1〜2 セルの粒の数 (1000 セルあたり、サンドとモーブ) */
  const measure = (preset: typeof A, seed: number, scale = 1, w = 512, h = 512) => {
    const { grid } = genGrowth(w, h, seed, scale, preset);
    if (!grid) throw new Error("grid が無い");
    const { gw, gh, cellColor: g } = grid;
    const area = [0, 0, 0];
    const largest = [0, 0, 0];
    let specks = 0;
    const seen = new Uint8Array(g.length);
    for (let i = 0; i < g.length; i++) {
      area[g[i]]++;
      if (seen[i]) continue;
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
          if (seen[j] || g[j] !== g[i]) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      largest[g[i]] = Math.max(largest[g[i]], size);
      if (size <= 2 && g[i] !== DARK) specks++;
    }
    const n = g.length;
    return {
      area: area.map((v) => v / n),
      largest: largest.map((v) => v / n),
      specks: (specks / n) * 1000,
    };
  };

  // 布の写真の実測: サンド 0.49 / モーブ 0.40 / ダークブラウン 0.11
  it.each([
    [512, 512, 0.7],
    [512, 512, 1],
    [512, 512, 2],
    [512, 1536, 1],
    [1536, 512, 1],
  ])("%s×%s ×%s: 面積比が実測に近い", (w, h, scale) => {
    for (const seed of SEEDS) {
      const { area } = measure(A, seed, scale, w, h);
      expect(maxAreaDiff(area, [0.49, 0.4, 0.11]), `seed ${seed}`).toBeLessThan(0.035);
    }
  });
  it("温帯林型の配色替えではない: モーブは少数の大きな面、ダークブラウンは離れた小片", () => {
    const tw = PRESETS.cadpat.layers as { min: number; max: number }[];
    const small = {
      ...A,
      layers: layers.map((l, i) => (i ? l : { ...l, min: tw[0].min, max: tw[0].max })),
    };
    // 塊を温帯林型の大きさにすると、広い面が無くなり境目が増える
    const blobs = (preset: typeof A, seed: number) => {
      const { grid } = genGrowth(512, 512, seed, 1, {
        ...preset,
        layers: [(preset.layers as object[])[0]],
      });
      if (!grid) throw new Error("grid が無い");
      const { gw, cellColor: g } = grid;
      let edge = 0;
      for (let i = 0; i < g.length; i++) if ((i + 1) % gw && g[i] !== g[i + 1]) edge++;
      return edge / g.length;
    };
    for (const seed of SEEDS) {
      const { largest } = measure(A, seed);
      expect(largest[MAUVE], `seed ${seed}`).toBeGreaterThan(0.12);
      expect(largest[DARK], `seed ${seed}`).toBeGreaterThan(0.004);
      expect(largest[DARK], `seed ${seed}`).toBeLessThan(0.03);
      expect(blobs(small, seed) / blobs(A, seed), `seed ${seed}`).toBeGreaterThan(1.4);
    }
  });
  it("境目がほつれ、1〜2 セルの粒が両側に散る (fray を外すと減る)", () => {
    const plain = { ...A, layers: layers.map((l) => ({ ...l, fray: undefined })) };
    for (const seed of SEEDS) {
      const { specks } = measure(A, seed);
      expect(specks, `seed ${seed}`).toBeGreaterThan(8);
      expect(specks, `seed ${seed}`).toBeLessThan(17);
      expect(measure(plain, seed).specks, `seed ${seed}`).toBeLessThan(5);
    }
  });
});
