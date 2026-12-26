// 引き伸ばした網目 (genScales) の不変条件。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset, toRGBA } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "kryptek";
const P = PRESETS[KEY] as Preset & { mesh: { holes: number }; fog: { share: number[] } };
const HEX = P.colors.map((c) => c.hex);

/** 網目を消して (むらの強さを負の側へ振り切って) 地だけを描く */
function ground(seed: number, w = 512) {
  const { mesh } = P;
  P.mesh = { ...mesh, R: [1, 1] } as typeof mesh;
  try {
    return generate(KEY, w, w, seed, 1);
  } finally {
    P.mesh = mesh;
  }
}

describe("genScales (クリプテック)", () => {
  it("地の割合の合計は 1", () => {
    expect(P.fog.share.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
  });

  it("地は溶け合う: 隣の画素との明るさの差が、どこも小さい", () => {
    for (const seed of [1234, 777, 211025]) {
      const w = 512;
      const px = toRGBA(ground(seed), HEX);
      let sharp = 0;
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w - 1; x++) {
          const i = (y * w + x) * 4;
          sharp += +(Math.abs(px[i] - px[i + 4]) > 24);
        }
      expect(sharp / (w * w), `seed ${seed}`).toBeLessThan(0.002);
    }
  });

  it("網目は布の一部にだけ載り、何も無い所も残る (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      const b = ground(seed).index;
      const drawn = a.reduce((n, v, i) => n + +(v !== b[i]), 0) / a.length;
      expect(drawn, `seed ${seed}`).toBeGreaterThan(0.2);
      expect(drawn, `seed ${seed}`).toBeLessThan(0.85);
    }
  });

  it("RGB で測っても継ぎ目の段差が内部と同程度", () => {
    const w = 384;
    const px = toRGBA(generate(KEY, w, w, 777, 1), HEX);
    const cut = (x: number) => {
      let s = 0;
      for (let y = 0; y < w; y++)
        s += Math.abs(px[(y * w + x) * 4] - px[(y * w + ((x + 1) % w)) * 4]);
      return s;
    };
    const all = Array.from({ length: w }, (_, x) => cut(x)).sort((p, q) => p - q);
    expect(cut(w - 1)).toBeLessThan(all[Math.floor(w * 0.95)] * 1.5);
  });

  it("両端のスケール・極端な縦横比で完走し、index は範囲内", () => {
    const n = P.colors.length;
    for (const [w, h, scale] of [
      [256, 256, 0.4],
      [256, 256, 10],
      [1024, 48, 1],
      [48, 1024, 1],
    ])
      expect(Math.max(...generate(KEY, w, h, 5, scale).index)).toBeLessThan(
        n + ((n * (n - 1)) / 2) * 11,
      );
  });

  it("progress は単調増加で最後に 1", () => {
    const seen: number[] = [];
    generate(KEY, 256, 256, 5, 1, { progress: (f) => seen.push(f) });
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
    expect(seen.at(-1)).toBe(1);
  });
});

testSamePictureMore(KEY);
