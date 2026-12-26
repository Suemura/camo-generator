// 塊の縁の片側だけに付く影 (genGrowth の growShade) の不変条件
import { describe, expect, it } from "vitest";
import { generate, genGrowth, PRESETS } from "../../src/core/camo.js";
import { libraryByHex } from "../../src/data/palette";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "marpat_snow";
const P = PRESETS[KEY];
const SEEDS = [1234, 777, 211025];
const [WHITE, LIGHT, GREY, DARK] = [0, 1, 2, 3];

type Shade = { color: number; keep?: number };
const shades = P.growShade as Shade[];
const run = (p: object, seed: number, scale = 1, tileable = true) => {
  const g = genGrowth(256, 384, seed, scale, p as typeof P, { tileable }).grid;
  if (!g) throw new Error("grid が無い");
  return g;
};

describe("米海兵隊 雪上迷彩 (片側の影)", () => {
  it.each([
    [1, true],
    [2, true],
    [1, false],
  ])("×%f タイル %s: 濃い影は、右上にグレーがあるセルにだけ付く", (scale, tileable) => {
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: g } = run(P, seed, scale, tileable);
      let n = 0;
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          if (g[y * gw + x] !== DARK) continue;
          n++;
          // 継ぎ目を越えて見る。タイルにしないときは、端の外を根拠にした影が無いことも確かめる
          if (!tileable) expect(x + 1 < gw && y - 1 >= 0).toBe(true);
          expect(g[((y - 1 + gh) % gh) * gw + ((x + 1) % gw)]).toBe(GREY);
        }
      expect(n, `seed ${seed}`).toBeGreaterThan(20);
    }
  });

  it("淡い縁は、左下にグレーがあるセルにだけ付く (右と上の縁)", () => {
    // 淡い塊の層と区別するため、淡い側の影だけを掛けて、掛けないときと違うセルを調べる
    const light = shades.filter((s) => s.color === LIGHT);
    expect(light).toHaveLength(1);
    for (const seed of SEEDS) {
      const plain = run({ ...P, growShade: undefined }, seed).cellColor;
      const { gw, gh, cellColor: g } = run({ ...P, growShade: light }, seed);
      let n = 0;
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          if (g[y * gw + x] === plain[y * gw + x]) continue;
          n++;
          expect(g[((y + 1) % gh) * gw + ((x - 1 + gw) % gw)]).toBe(GREY);
        }
      expect(n, `seed ${seed}`).toBeGreaterThan(20);
    }
  });

  it("keep を外すと、影が付くべき縁のすべてに付く", () => {
    const full = { ...P, growShade: shades.map((s) => ({ ...s, keep: 1 })) };
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: g } = run(full, seed);
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          const v = g[y * gw + x];
          if (v !== WHITE && v !== LIGHT) continue;
          expect(g[((y - 1 + gh) % gh) * gw + ((x + 1) % gw)]).not.toBe(GREY);
        }
    }
  });

  it("影は塊の形を変えず、影の色のセルだけを足す", () => {
    for (const seed of SEEDS) {
      const plain = run({ ...P, growShade: undefined }, seed).cellColor;
      const shaded = run(P, seed).cellColor;
      for (let i = 0; i < plain.length; i++) {
        if (plain[i] === GREY) expect(shaded[i]).toBe(GREY);
        else if (shaded[i] !== plain[i]) expect([LIGHT, DARK]).toContain(shaded[i]);
      }
    }
  });

  it("面積比が実物に近い (白 0.77 / 淡 0.11 / 灰 0.10 / 濃 0.02)", () => {
    for (const seed of SEEDS) {
      const n = [0, 0, 0, 0];
      const { index } = generate(KEY, 512, 512, seed, 1);
      for (const v of index) n[v]++;
      [0.77, 0.11, 0.1, 0.02].forEach((want, c) => {
        expect(Math.abs(n[c] / index.length - want), `色 ${c} seed ${seed}`).toBeLessThan(0.03);
      });
    }
  });

  it("画面と書き出しで同じ絵になる", () => {
    for (const scale of [0.7, 1, 2]) expectSamePicture(KEY, scale);
    expectSamePicture(KEY, 1, 777, false);
  });

  it("既定色がこの迷彩の名前で引ける", () => {
    for (const c of P.colors) expect(libraryByHex(c.hex)?.id).toMatch(/^marpat_snow-/);
  });
});
