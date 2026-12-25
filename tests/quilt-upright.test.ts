// P.upright (上下反転の禁止) の回帰ガード。TAZ 83 は緑・赤の斑の下端だけが櫛歯状に毛羽立つ。
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

const SIZE = 512;
const TAN = 1;
const FRINGED = [2, 3]; // 緑・赤

/** 幅 6px 未満でタンへ突き出た歯の画素を、根元の向き (上 = 下向きの歯) で数える */
function countTeeth(index: Uint8Array): { down: number; up: number } {
  const at = (x: number, y: number) => index[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  let down = 0;
  let up = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const v = at(x, y);
      if (!FRINGED.includes(v) || at(x - 3, y) !== TAN || at(x + 3, y) !== TAN) continue;
      const rootAt = (dy: number) => [-3, 0, 3].every((dx) => at(x + dx, y + dy) === v);
      const above = rootAt(-5);
      const below = rootAt(5);
      if (above && !below) down++;
      if (below && !above) up++;
    }
  }
  return { down, up };
}

describe("クイルトの上下固定 (upright)", () => {
  it("upright を持つのは taz83 だけ", () => {
    const keys = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => PRESETS[k].upright !== undefined,
    );
    expect(keys).toEqual(["taz83"]);
  });

  it("taz83 の毛羽は下向きが優勢", () => {
    for (const seed of [1234, 777, 211025]) {
      const { down, up } = countTeeth(generate("taz83", SIZE, SIZE, seed, 1.0).index);
      expect(down, `seed=${seed}: down=${down} up=${up}`).toBeGreaterThan(up * 2);
    }
  });
});
