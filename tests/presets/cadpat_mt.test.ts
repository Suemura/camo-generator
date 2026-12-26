// 参照から数えた面積比と、色の登録
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../../src/core/camo.js";
import { libraryByHex } from "../../src/data/palette";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "cadpat_mt";
const AREA = [0.35, 0.27, 0.17, 0.18, 0.03];

describe("CADPAT 多地形型", () => {
  it("3 シードの平均の面積比が、実物から数えた値と 0.05 以内で合う", () => {
    const seeds = [1234, 777, 211025];
    const n = AREA.map(() => 0);
    for (const seed of seeds) for (const v of generate(KEY, 512, 512, seed, 1).index) n[v]++;
    AREA.forEach((want, c) => {
      expect(Math.abs(n[c] / (512 * 512 * seeds.length) - want), `色 ${c}`).toBeLessThan(0.05);
    });
  });

  it.each([0.4, 1, 10])("×%f: どのシードでも全色が残る", (scale) => {
    for (let seed = 1; seed <= 20; seed++) {
      const used = new Set(generate(KEY, 256, 256, seed * 37, scale).index);
      expect(used.size, `seed ${seed * 37}`).toBe(AREA.length);
    }
  });

  it("画面と書き出しで同じ絵になる", () => {
    for (const scale of [0.7, 1, 2]) expectSamePicture(KEY, scale);
  });

  it("既定色がこの迷彩の名前で引ける", () => {
    for (const c of PRESETS[KEY].colors) expect(libraryByHex(c.hex)?.id).toMatch(/^cadpat_mt-/);
  });
});
