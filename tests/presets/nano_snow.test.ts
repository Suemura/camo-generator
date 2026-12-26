import { describe, expect, it } from "vitest";
import { generate, genGrowth, PRESETS } from "../../src/core/camo.js";
import { M2008_LAYERS } from "../../src/presets/_shared/m2008tr.js";
import { testSamePictureMore } from "../helpers/same-picture";

const WHITE = 0;
const LIGHT = 1;
const BROWN = 3;

describe("Nano 雪上型", () => {
  it("乾燥地型の版を下地に共有し、白い島はカーキの島の中に収まる", () => {
    const P = PRESETS.nano_snow as typeof PRESETS.nano_snow & {
      layers: typeof M2008_LAYERS;
      remap: number[];
    };
    expect(P.layers.slice(0, M2008_LAYERS.length)).toEqual(M2008_LAYERS);
    const khaki = generate("m2008tr", 256, 256, 1234, 1).index;
    const full = generate("nano_snow", 256, 256, 1234, 1).index;
    // 下地だけを描けば、白は乾燥地型のカーキと同じ形になる
    const base = genGrowth(256, 256, 1234, 1, { ...P, layers: M2008_LAYERS }).index;
    expect(base.map((c) => +(c === WHITE))).toEqual(khaki.map((c) => +(c === 1)));
    let white = 0;
    let inside = 0;
    full.forEach((c, i) => {
      if (c !== WHITE) return;
      white++;
      if (khaki[i] === 1) inside++;
    });
    expect(inside / white).toBeGreaterThan(0.75);
  });

  it("褐色は大小の粒に崩れ、間に白と薄い灰がのぞく", () => {
    const { grid } = generate("nano_snow", 512, 512, 777, 1);
    const { gw, gh, cellColor: g } = grid!;
    const seen = new Uint8Array(g.length);
    let grains = 0;
    let largest = 0;
    let area = 0;
    const touch = [0, 0, 0, 0];
    for (let s = 0; s < g.length; s++) {
      if (g[s] !== BROWN || seen[s]) continue;
      const stack = [s];
      seen[s] = 1;
      let n = 0;
      while (stack.length) {
        const p = stack.pop()!;
        const x = p % gw;
        const y = (p / gw) | 0;
        n++;
        for (const q of [
          y * gw + ((x + 1) % gw),
          y * gw + ((x + gw - 1) % gw),
          ((y + 1) % gh) * gw + x,
          ((y + gh - 1) % gh) * gw + x,
        ]) {
          touch[g[q]]++;
          if (g[q] === BROWN && !seen[q]) {
            seen[q] = 1;
            stack.push(q);
          }
        }
      }
      grains++;
      area += n;
      largest = Math.max(largest, n);
    }
    expect(area / g.length).toBeGreaterThan(0.17);
    expect(area / g.length).toBeLessThan(0.23);
    expect(grains).toBeGreaterThan(200);
    expect(largest / g.length).toBeLessThan(0.05);
    expect((touch[WHITE] + touch[LIGHT]) / (touch[0] + touch[1] + touch[2])).toBeGreaterThan(0.8);
  });

  testSamePictureMore("nano_snow");
});
