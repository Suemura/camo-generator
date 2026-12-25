// セル格子上のクイルト (P.cells / P.spread、ABU) の構造不変条件。
// 実物の輪郭は縦横の階段だけなので、すべての画素がセル格子に乗ることを固定する。
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];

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
  it("cells / spread を持つのは abu だけ", () => {
    const keys = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].cells !== undefined || PRESETS[k].spread !== undefined,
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

  it("出力寸法を変えても同じ絵になる (プレビュー 768px と書き出し 2048px)", () => {
    for (const seed of SEEDS) {
      const a = generate("abu", 768, 768, seed, 1.0).grid;
      const b = generate("abu", 2048, 2048, seed, 1.0).grid;
      expect(b?.cellColor).toEqual(a?.cellColor);
    }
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

  // ソース図案の最長は 11 セル。パッチが矩形に切れると 20 セル以上の直線が出る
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
