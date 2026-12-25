// 最上層の版 (topLayer) の面積の回帰ガード。黒が大きな塊しか無い wz93 では、低スケールや横長の
// キャンバスで刷れる成分が 1 つも残らず、下刷りの黒だけが消えて 3 色になっていた。
import { describe, expect, it } from "vitest";
import { generate } from "../src/core/camo.js";

const BLACK = 3;

describe("topLayer", () => {
  it.each([
    [512, 512, 0.4],
    [512, 512, 0.5],
    [512, 512, 0.6],
    [512, 512, 0.7],
    [1536, 512, 1.0],
    [1536, 512, 0.4], // 最小の成分でも目標面積を超え、黒の版を縮めて刷る
    [2400, 800, 1.0],
    [1920, 1080, 0.5],
  ])("wz93 は %i×%i ×%f でも黒が目標 (14 パーセント) 前後に収まる", (w, h, scale) => {
    const { index } = generate("wz93", w, h, 1234, scale);
    let n = 0;
    for (const v of index) if (v === BLACK) n++;
    expect(n / index.length).toBeGreaterThan(0.1);
    expect(n / index.length).toBeLessThan(0.24);
  });
});
