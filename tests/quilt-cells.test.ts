// セル格子上のクイルト (P.cells / P.spread、ABU) の構造不変条件。
// 実物の輪郭は縦横の階段だけなので、すべての画素がセル格子に乗ることを固定する。
import { describe, expect, it } from "vitest";
import { PREVIEW_EDGE } from "../src/components/Preview";
import { cellGrid, generate, PRESETS, type PresetKey } from "../src/core/camo.js";
import { previewSize } from "../src/lib/generate";
import { PAPER_PRESETS, PX_PRESETS, toPx } from "../src/lib/units";

const SEEDS = [1234, 777, 211025];

// UI で選べる寸法 (用紙・生地は主な DPI) と代表的な画面寸法。縦横の両方
const SIZES: [number, number][] = [
  ...PX_PRESETS.map((n): [number, number] => [n, n]),
  ...PAPER_PRESETS.flatMap((p) =>
    [72, 96, 150, 300, 600].map((d): [number, number] => [toPx(p.w, "mm", d), toPx(p.h, "mm", d)]),
  ),
  [1200, 630],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
  [1080, 1350],
].flatMap(([w, h]): [number, number][] => [
  [w, h],
  [h, w],
]);

/** 隣り合う 2 列の間で同じ色の組が縦に続く最長の長さ (セル)。継ぎ目が矩形の断面で残ると長くなる */
function longestVerticalEdge(cell: Uint8Array, gw: number, gh: number): number {
  let max = 0;
  for (let x = 0; x < gw - 1; x++) {
    let run = 0;
    let prev = -1;
    for (let y = 0; y < gh; y++) {
      const a = cell[y * gw + x];
      const b = cell[y * gw + x + 1];
      const pair = a === b ? -1 : a * 8 + b;
      run = pair === -1 ? 0 : pair === prev ? run + 1 : 1;
      prev = pair;
      if (run > max) max = run;
    }
  }
  return max;
}

describe("セル格子上のクイルト (cells)", () => {
  it("クイルト系で cells / spread を持つのは abu だけ", () => {
    const keys = (Object.keys(PRESETS) as PresetKey[]).filter(
      // cells は他の手法 (鱗分割など) も別の意味で使う
      (k) =>
        PRESETS[k].kind === "quilt" &&
        (PRESETS[k].cells !== undefined || PRESETS[k].spread !== undefined),
    );
    expect(keys).toEqual(["abu"]);
  });

  it.each([
    [512, 512, 1.0],
    [500, 333, 1.5],
    [300, 900, 4],
  ])("%ix%i・scale %f で、index は grid の最近傍展開と全画素一致する", (w, h, scale) => {
    const { index, grid } = generate("abu", w, h, 1234, scale);
    if (!grid) throw new Error("grid missing");
    const { gw, gh, cellColor } = grid;
    expect(cellColor.length).toBe(gw * gh);
    let bad = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (
          index[y * w + x] !== cellColor[Math.floor((y * gh) / h) * gw + Math.floor((x * gw) / w)]
        )
          bad++;
    expect(bad).toBe(0);
  });

  // 縦のセル数が 1 行ずれるだけでパッチの配置がすべて変わる
  it("プレビューと書き出しの格子数が、UI の寸法とスケール 0.4〜10 で一致する", () => {
    const bad: string[] = [];
    for (const [w, h] of SIZES) {
      const p = previewSize(w, h, PREVIEW_EDGE);
      for (let i = 4; i <= 100; i++) {
        const a = cellGrid(w, h, i / 10, PRESETS.abu);
        const b = cellGrid(p.w, p.h, i / 10, PRESETS.abu);
        if (a.gw !== b.gw || a.gh !== b.gh)
          bad.push(`${w}x${h} ×${i / 10}: ${a.gw}x${a.gh} / ${b.gw}x${b.gh}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it.each([
    [2048, 2048, 1.0],
    [2550, 3300, 1.1], // Letter 300dpi。丸めだけで縦が 182 / 183 行に割れていた
    [2480, 3508, 2.1],
    [600, 3000, 3], // 縦長: 横のセル数がプレビューの画素数で抑えられる
  ])("%ix%i・scale %f のプレビューと書き出しが同じ絵になる", (w, h, scale) => {
    const p = previewSize(w, h, PREVIEW_EDGE);
    const a = generate("abu", p.w, p.h, 1234, scale).grid;
    const b = generate("abu", w, h, 1234, scale).grid;
    expect([b?.gw, b?.gh]).toEqual([a?.gw, a?.gh]);
    expect(b?.cellColor).toEqual(a?.cellColor);
  });

  it("4 色すべてが出て、面積比がソース図案から大きく外れない", () => {
    const frac = PRESETS.abu.frac as number[];
    const mean = [0, 0, 0, 0];
    for (const seed of SEEDS) {
      const { index } = generate("abu", 512, 512, seed, 1.0);
      for (const v of index) mean[v] += 1 / (index.length * SEEDS.length);
    }
    mean.forEach((m, c) => {
      expect(Math.abs(m - frac[c]), `色 ${c}`).toBeLessThan(0.1);
      expect(m, `色 ${c}`).toBeGreaterThan(0.03);
    });
  });

  // ソース図案の最長は 9 セル。パッチが矩形に切れると 20 セル以上の直線が出る
  it("パッチの継ぎ目が長い直線として残らない", () => {
    for (const seed of SEEDS) {
      const g = generate("abu", 512, 512, seed, 1.0).grid;
      if (!g) throw new Error("grid missing");
      expect(longestVerticalEdge(g.cellColor, g.gw, g.gh)).toBeLessThanOrEqual(14);
    }
  });

  it("極端な寸法と scale でも全画素が 4 色で埋まる", () => {
    for (const [w, h, scale] of [
      [2048, 48, 0.4],
      [48, 2048, 1],
      [256, 1024, 10],
    ])
      for (const tileable of [true, false]) {
        const { index } = generate("abu", w, h, 1234, scale, { tileable });
        expect(index.every((v) => v < 4)).toBe(true);
      }
  }, 60_000);
});
