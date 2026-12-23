import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";

describe("角片単位のクラスタ成長 (MM-14)", () => {
  it("brush / chain / growClean を使うのは mm14 だけ (既存の成長系へ波及しない)", () => {
    const users = Object.entries(PRESETS)
      .filter(([, P]) => /"(brush|chain|growClean)":/.test(JSON.stringify(P)))
      .map(([key]) => key);
    expect(users).toEqual(["mm14"]);
  });

  it.each([1234, 777, 211025])("暗色は約 3%% のまま全スケールで刷り切れる (seed %i)", (seed) => {
    for (const scale of [0.7, 1, 2, 5]) {
      const { index } = generate("mm14", 512, 512, seed, scale);
      const dark = index.reduce((n: number, c: number) => n + (c === 4 ? 1 : 0), 0) / index.length;
      expect(dark).toBeGreaterThan(0.02);
      expect(dark).toBeLessThan(0.04);
    }
  });
});
