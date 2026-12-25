// 面積比 (src/lib/area.ts)。中間色の index を両側の色へ振り分けること
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";
import { areaShares } from "../src/lib/area";

const total = (v: number[]) => v.reduce((a, b) => a + b, 0);

describe("areaShares", () => {
  it("色ごとの画素数の割合を返し、使われない色は 0 にする", () => {
    expect(areaShares({ index: Uint8Array.from([0, 0, 0, 1]) }, 3)).toEqual([0.75, 0.25, 0]);
  });

  it("中間色を含む柄でも、合計が 1 で全色が現れる", () => {
    const n = PRESETS.multicam.colors.length;
    const res = generate("multicam", 256, 256, 1234, 1);
    expect(Math.max(...res.index)).toBeGreaterThanOrEqual(n);
    const shares = areaShares(res, n);
    expect(total(shares)).toBeCloseTo(1, 1);
    expect(Math.min(...shares)).toBeGreaterThan(0);
  });
});
