// 葉の束 (genSheaf) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - 版ごとの面積比が実測に追従し、2 版の重なりは独立に置いたときの割合になる
//   - 束の版は破片の版の形を変えない (index は版のビット和)
//   - 細線と点描は、画面の 1px より細くなる高スケールでも緑の面積を膨らませない
import { describe, expect, it } from "vitest";
import { generate, genSheaf, PRESETS, type Preset } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "sap73";
const P = PRESETS[KEY] as Preset;
type Part = Record<string, unknown>;
const sheaf = P.sheaf as Part;
const W = 512;
/** 版の面積比。bit 1: 赤茶、2: 緑 */
const plate = (a: Uint8Array, bit: number) =>
  a.reduce((n, v) => n + (v & bit ? 1 : 0), 0) / a.length;

describe("sap73 の葉の束と破片", () => {
  it("版ごとの面積比が実測 (赤茶 0.31 / 緑 0.30) に追従する (100 シード)", () => {
    let both = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const { index } = generate(KEY, W, W, seed, 1);
      expect(Math.abs(plate(index, 1) - 0.31), `seed ${seed}`).toBeLessThan(0.02);
      expect(Math.abs(plate(index, 2) - 0.3), `seed ${seed}`).toBeLessThan(0.03);
      both += index.reduce((n, v) => n + (v === 3 ? 1 : 0), 0) / index.length / 100;
    }
    expect(Math.abs(both - 0.097)).toBeLessThan(0.015);
  }, 30_000);

  it("束の版は破片の版の形を変えない", () => {
    const a = generate(KEY, W, W, 777, 1).index;
    const b = genSheaf(W, W, 777, 1, { ...P, sheaf: { ...sheaf, frac: 0.15 } }).index;
    expect(b).not.toEqual(a);
    expect(b.map((v) => v & 1)).toEqual(a.map((v) => v & 1));
  });

  it("根元の抜きが緑の版に地を残す", () => {
    const none = { ...sheaf, slit: { ...(sheaf.slit as Part), n: [0, 0] } };
    // 面積は frac で合わせ直されるので、輪郭の長さで比べる
    const edge = (p: Preset) => {
      const { index } = genSheaf(W, W, 1234, 1, p);
      let n = 0;
      for (let i = 1; i < index.length; i++) if ((index[i] ^ index[i - 1]) & 2) n++;
      return n;
    };
    expect(edge(P)).toBeGreaterThan(edge({ ...P, sheaf: none }));
  });

  it("細線と点描は、scale 10 でも緑を膨らませない", () => {
    const bare = {
      ...sheaf,
      hair: { ...(sheaf.hair as Part), n: [0, 0] },
      speck: { ...(sheaf.speck as Part), n: [0, 0] },
    };
    for (const scale of [1, 2, 10]) {
      const fine = plate(generate(KEY, W, W, 1234, scale).index, 2);
      const gain = fine - plate(genSheaf(W, W, 1234, scale, { ...P, sheaf: bare }).index, 2);
      expect(gain, `scale ${scale}`).toBeLessThan(0.04);
    }
    // 細線と点描は、scale 1 で実際に描かれている
    const a = generate(KEY, W, W, 1234, 1).index;
    expect(a).not.toEqual(genSheaf(W, W, 1234, 1, { ...P, sheaf: bare }).index);
  });

  testSamePictureMore(KEY);
});
