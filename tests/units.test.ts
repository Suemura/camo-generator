import { describe, expect, it } from "vitest";
import { LIMITS } from "@/lib/state";
import { screenPx, WALLPAPER_PRESETS } from "@/lib/units";

describe("壁紙のサイズ", () => {
  it("候補はすべて書き出せる範囲にある", () => {
    for (const { w, h } of WALLPAPER_PRESETS) {
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(LIMITS.px.min);
      expect(Math.max(w, h)).toBeLessThanOrEqual(LIMITS.px.max);
    }
  });

  it("画面の実画素数を返す", () => {
    expect(screenPx({ width: 390, height: 844 }, 3)).toEqual({ w: 1170, h: 2532 });
    expect(screenPx({ width: 1536, height: 864 }, 1.25)).toEqual({ w: 1920, h: 1080 });
  });

  it("範囲を外れる画面は、縦横比を保って範囲に収める", () => {
    expect(screenPx({ width: 320, height: 640 }, 1)).toEqual({ w: 512, h: 1024 });
    expect(screenPx({ width: 5120, height: 2560 }, 2)).toEqual({ w: 8192, h: 4096 });
  });
});
