// 配色替え派生: 形状を共有元と参照で共有し、色だけを替えていること
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

const pairs: [PresetKey, PresetKey, number[]?][] = [
  ["pla07_arid", "pla07"],
  ["pla07_woodland", "pla07_ocean"],
  ["pla07_urban", "pla07_ocean"],
  ["emr_desert", "emr", [0, 1, 2, 2]],
];

describe.each(pairs)("%s は %s の配色替え", (key, base, remap) => {
  // PNG は index、SVG は grid.cellColor を描くので、両方が同じ写像でないと書き出し形式で模様が食い違う
  it.each([{ tileable: false }, { tileable: true }])(
    "index と grid.cellColor が共有元の写像と一致する (%o)",
    (opt) => {
      const a = generate(key, 192, 160, 1234, 1, opt);
      const b = generate(base, 192, 160, 1234, 1, opt);
      if (!a.grid || !b.grid) throw new Error("growth は grid を返す");
      const map = (src: Uint8Array) => (remap ? src.map((v) => remap[v]) : src);
      expect(a.index).toEqual(map(b.index));
      expect(a.grid.cellColor).toEqual(map(b.grid.cellColor));
      expect(new Set(a.index).size).toBe(PRESETS[key].colors.length);
    },
  );
});

// quilt と layered は grid を持たず、SVG も出さないので、index だけを比べる
it.each<[PresetKey, PresetKey]>([
  ["dpdu", "auscam"],
  ["dpnu", "auscam"],
  ["pla99_navy", "woodland"],
  ["k17_coast", "k17_navy"],
])("%s は %s の配色替え", (key, base) => {
  for (const opt of [{ tileable: false }, { tileable: true }]) {
    const a = generate(key, 192, 160, 1234, 1, opt);
    expect(a.index).toEqual(generate(base, 192, 160, 1234, 1, opt).index);
    expect(new Set(a.index).size).toBe(PRESETS[key].colors.length);
  }
});
