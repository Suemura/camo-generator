import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";

/** 暗色 (版 4) の 8 連結成分の、縦横いずれか長い方の広がりの最大 (セル) */
function darkExtent(w: number, h: number, seed: number): number {
  const { grid } = generate("mm14", w, h, seed, 1);
  if (!grid) throw new Error("成長系は grid を返す");
  const { gw, gh, cellColor } = grid;
  const seen = new Uint8Array(gw * gh);
  let best = 0;
  for (let start = 0; start < gw * gh; start++) {
    if (seen[start] || cellColor[start] !== 4) continue;
    const stack = [start];
    seen[start] = 1;
    let [x0, x1, y0, y1] = [gw, 0, gh, 0];
    while (stack.length) {
      const i = stack.pop() as number;
      const x = i % gw;
      const y = (i / gw) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (let ny = Math.max(0, y - 1); ny <= Math.min(gh - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(gw - 1, x + 1); nx++) {
          const n = ny * gw + nx;
          if (seen[n] || cellColor[n] !== 4) continue;
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    best = Math.max(best, x1 - x0 + 1, y1 - y0 + 1);
  }
  return best;
}

describe("角片単位のクラスタ成長 (MM-14)", () => {
  it("brush / chain / growClean の利用先をオプションごとに固定する (既存の成長系へ波及しない)", () => {
    const usersOf = (option: string) =>
      Object.entries(PRESETS)
        .filter(([, P]) => JSON.stringify(P).includes(`"${option}":`))
        .map(([key]) => key);
    expect(usersOf("brush")).toEqual([
      "mm14",
      "jasdf_digital",
      "m10rs",
      "m2008tr",
      "jmsdf_digital",
      "rmn_digital",
      "pcg_blue",
      "doreng_layar",
      "mm14_navy",
    ]);
    expect(usersOf("chain")).toEqual(["mm14", "mm14_navy"]);
    expect(usersOf("growClean")).toEqual([
      "mm14",
      "m10rs",
      "ttsmkk44",
      "m2008tr",
      "rmn_digital",
      "pcg_blue",
      "mm14_navy",
    ]);
  });

  it.each([1234, 777, 211025])("暗色は約 3%% のまま全スケールで刷り切れる (seed %i)", (seed) => {
    for (const scale of [0.7, 1, 2, 5]) {
      const { index } = generate("mm14", 512, 512, seed, scale);
      const dark = index.reduce((n: number, c: number) => n + (c === 4 ? 1 : 0), 0) / index.length;
      expect(dark).toBeGreaterThan(0.02);
      expect(dark).toBeLessThan(0.04);
    }
  });

  // 長さの基準を面積 gw*gh にすると、横長で鎖が消え (平均 7 セル前後)、縦長で画面を横切る (平均 50 セル超)
  it.each([
    [512, 512],
    [2048, 512],
    [1920, 1080],
    [512, 2048],
  ])("鎖の長さがキャンバスの縦横比に左右されない (%i×%i)", (w, h) => {
    const seeds = [1, 2, 3, 1234, 777, 211025];
    const mean = seeds.reduce((sum, seed) => sum + darkExtent(w, h, seed), 0) / seeds.length;
    expect(mean).toBeGreaterThan(10);
    expect(mean).toBeLessThan(30);
  });
});
