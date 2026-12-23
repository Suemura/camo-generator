// 配色替え派生 (growth): 形状を共有元と参照で共有し、色だけを替えていること
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

const pairs: [PresetKey, PresetKey, number[]?][] = [
  ["pla07_arid", "pla07"],
  ["pla07_woodland", "pla07_ocean"],
  ["pla07_urban", "pla07_ocean"],
  ["emr_desert", "emr", [0, 1, 2, 2]],
];

describe.each(pairs)("%s は %s の配色替え", (key, base, remap) => {
  it.each([{ tileable: false }, { tileable: true }])(
    "index が共有元の写像と一致する (%o)",
    (opt) => {
      const a = generate(key, 192, 160, 1234, 1, opt);
      const b = generate(base, 192, 160, 1234, 1, opt);
      expect(a.index).toEqual(remap ? b.index.map((v) => remap[v]) : b.index);
      expect(new Set(a.index).size).toBe(PRESETS[key].colors.length);
    },
  );
});
