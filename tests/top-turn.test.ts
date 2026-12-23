// 最上層の 90 度回転 (topTurn) の回帰ガード。非正方キャンバスでは回すと短辺を超える成分があり、
// トーラス上で自分自身に重なるので回さない。ソースを細長い横棒の合成図案に差し替えて観測する
// (最上層は applyTopLayer が全て刷り直すため、出力の値 3 は刷った棒だけになる)。
import { describe, expect, it, vi } from "vitest";
import { generate } from "../src/core/camo.js";

vi.mock("../src/core/vegetatosrc.js", () => {
  const W = 600;
  const H = 600;
  const bytes: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // 地は 3 色の斜め帯、値 3 は縁に接しない 300×20 の横棒
      const bar = x >= 150 && x < 450 && y % 100 >= 40 && y % 100 < 60;
      const v = bar ? 3 : Math.floor((x + y) / 40) % 3;
      bytes.push((v << 6) | 1);
    }
  }
  return {
    VEGETATO_SRC_W: W,
    VEGETATO_SRC_H: H,
    VEGETATO_SRC_RLE: btoa(bytes.map((b) => String.fromCharCode(b)).join("")),
  };
});

/** 値 v が縦に連続する最大長 (トーラス。上限はキャンバスの高さ) */
function longestVerticalRun(index: Uint8Array, w: number, h: number, v: number): number {
  let longest = 0;
  for (let x = 0; x < w; x++) {
    let run = 0;
    for (let y = 0; y < h * 2; y++) {
      run = index[(y % h) * w + x] === v ? run + 1 : 0;
      longest = Math.max(longest, Math.min(run, h));
    }
  }
  return longest;
}

describe("topTurn", () => {
  it("非正方キャンバスでは回すと短辺を超える成分を回さない", () => {
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate("vegetato", 512, 128, seed, 1.0);
      expect(index).toContain(3);
      expect(longestVerticalRun(index, 512, 128, 3)).toBeLessThan(64);
    }
  });
});
