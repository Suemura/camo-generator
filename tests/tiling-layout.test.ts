// 2D プレビューの並べ方: 指定した枚数が欠けずに収まり、1 枚は整数の画素になる
import { describe, expect, it } from "vitest";
import { parseTileCount, sheetInset, TILE_MAX, tileLayout } from "../src/lib/tiling";

const NONE = { top: 0, side: 0, bottom: 0 };

describe("並べ方", () => {
  it("正方形 1 枚は、切れずに中央へ正方形で出る", () => {
    const l = tileLayout({ w: 1000, h: 600 }, { w: 1024, h: 1024 }, { cols: 1, rows: 1 }, NONE, 2);
    expect(l).toEqual({ tile: { w: 1200, h: 1200 }, x: 400, y: 0, w: 1200, h: 1200 });
  });
  it.each([
    [1, 1],
    [3, 2],
    [2, 7],
    [TILE_MAX, TILE_MAX],
  ])("%i × %i 枚が範囲に収まる", (cols, rows) => {
    for (const area of [
      { w: 1440, h: 686 },
      { w: 390, h: 420 },
      { w: 390, h: 200 },
    ]) {
      const inset = sheetInset(area, true);
      const l = tileLayout(area, { w: 1024, h: 683 }, { cols, rows }, inset, 1.5);
      expect(Number.isInteger(l.tile.w) && Number.isInteger(l.tile.h)).toBe(true);
      expect([l.w, l.h]).toEqual([l.tile.w * cols, l.tile.h * rows]);
      expect(l.x).toBeGreaterThanOrEqual(0);
      expect(l.y).toBeGreaterThanOrEqual(Math.floor(inset.top * 1.5));
      expect(l.x + l.w).toBeLessThanOrEqual(area.w * 1.5 + 1);
      expect(l.y + l.h).toBeLessThanOrEqual(area.h * 1.5 + 1);
    }
  });
  it("枚数を決めないときは画面全体を埋める", () => {
    const l = tileLayout({ w: 1440, h: 686 }, { w: 1024, h: 512 }, null, NONE, 1);
    expect(l).toEqual({ tile: { w: 384, h: 192 }, x: 0, y: 0, w: 1440, h: 686 });
  });
  it("入力途中や範囲外は枚数とみなさない", () => {
    expect(["", " ", "0", "-1", "1.5", "abc", String(TILE_MAX + 1)].map(parseTileCount)).toEqual(
      Array(7).fill(null),
    );
    expect(parseTileCount("12")).toBe(12);
  });
});
