// 配色替えの検査。プリセットごとのテスト (tests/presets/<key>.test.ts) からも使う
import { expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../../src/core/camo.js";

/** key が base と同じ形で、色だけが違うこと。remap は base の色番号 → key の色番号 */
export function testRecolor(key: PresetKey, base: PresetKey, remap?: number[]) {
  // PNG は index、SVG は grid.cellColor を描くので、両方が同じ写像でないと書き出し形式で模様が食い違う
  it.each([{ tileable: false }, { tileable: true }])(`${key} は ${base} の配色替え (%o)`, (opt) => {
    const a = generate(key, 192, 160, 1234, 1, opt);
    const b = generate(base, 192, 160, 1234, 1, opt);
    const map = (src?: Uint8Array) => (remap ? src?.map((v) => remap[v]) : src);
    expect(a.index).toEqual(map(b.index));
    expect(a.grid?.cellColor).toEqual(map(b.grid?.cellColor));
    expect(new Set(a.index).size).toBe(PRESETS[key].colors.length);
  });
}
