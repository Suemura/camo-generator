// 弾ける斑の縁取り (genBurst の rim / sizes) の不変条件
import { describe, expect, it } from "vitest";
import { genBurst, generate, PRESETS } from "../../src/core/camo.js";
import { libraryByHex } from "../../src/data/palette";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "polsof_snow";
const P = PRESETS[KEY];
const SEEDS = [1234, 777, 211025];
const [WHITE, GREY, SAND, DARK] = [0, 1, 2, 3];

const grid = (seed: number, scale: number, w = 512, h = 512) => {
  const g = generate(KEY, w, h, seed, scale).grid;
  if (!g) throw new Error("grid が無い");
  return g;
};

describe("ポーランド特殊部隊 雪上迷彩 (縁取り)", () => {
  it.each([
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [1024, 256, 1],
    [256, 1024, 0.7],
  ])("%i×%i ×%f: どのシードでも 4 色が残り、塗る面積は 0.08〜0.15", (w, h, scale) => {
    for (let seed = 1; seed <= 20; seed++) {
      const n = [0, 0, 0, 0];
      for (const v of generate(KEY, w, h, seed * 37, scale).index) n[v]++;
      const a = 1 - n[WHITE] / (w * h);
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.08);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.15);
      for (const c of [GREY, SAND, DARK]) expect(n[c], `seed ${seed * 37}`).toBeGreaterThan(0);
    }
  });

  it("等倍では、縁の色が塗った所の 7 割前後を占める", () => {
    for (const seed of SEEDS) {
      const c = grid(seed, 1).cellColor;
      const ink = c.filter((v) => v !== WHITE).length;
      expect(c.filter((v) => v === DARK).length / ink).toBeCloseTo(0.7, 1);
    }
  });

  it.each([0.4, 1, 10])("×%f: 灰褐色と砂色は、白に直接触れない", (scale) => {
    for (const seed of SEEDS) {
      const { gw, gh, cellColor: c } = grid(seed, scale);
      let touch = 0;
      for (let y = 0; y < gh; y++)
        for (let x = 0; x < gw; x++) {
          const v = c[y * gw + x];
          for (const u of [c[y * gw + ((x + 1) % gw)], c[((y + 1) % gh) * gw + x]])
            if (
              (v === WHITE && (u === GREY || u === SAND)) ||
              (u === WHITE && (v === GREY || v === SAND))
            )
              touch++;
        }
      expect(touch, `seed ${seed}`).toBe(0);
    }
  });

  it("rim は塗る場所を変えない", () => {
    for (const seed of SEEDS) {
      const plain = genBurst(512, 512, seed, 1, { ...P, rim: undefined }).index;
      const { index } = generate(KEY, 512, 512, seed, 1);
      expect(index.map((v) => (v ? 1 : 0))).toEqual(plain);
    }
  });

  it("極端に細長いキャンバスを小さいスケールで出しても、地が残る", () => {
    // 粒が数百個しか入らず、塗る面積はシードで振れる。斑で埋まらないことだけを見る
    for (let seed = 1; seed <= 20; seed++) {
      const { index } = generate(KEY, 4096, 64, seed * 37, 0.4);
      const a = index.filter((v) => v !== WHITE).length / index.length;
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.01);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.25);
    }
  });

  it.each([0.4, 2, 10])("×%f: 画面と書き出しが同じ絵になる", (scale) => {
    for (const seed of SEEDS) expectSamePicture(KEY, scale, seed);
  });

  it("どの色も、カラーライブラリで自分の迷彩の色として引ける", () => {
    for (const c of P.colors)
      expect(libraryByHex(c.hex)?.id, c.name).toMatch(new RegExp(`^${KEY}-`));
  });
});
