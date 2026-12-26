// 階段状の胴に短い指が付く塊 (INK.glove) と、黄色の版への重ね刷り。スナップショットが見ない性質を固定する:
//   - 赤茶と黄土の胴から指が出て、間に湾が残る
//   - 黄色の塊は赤茶の下へ寄せて置く (order / beside)。重なりの色を外しても、赤茶の版の形は変わらない
//   - 面積比が実測に追従し、どのシードでも主な色が欠けない
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type Preset } from "../../src/core/camo.js";
import { misplaced, testSamePictureMore } from "../helpers/same-picture";

const KEY = "arido75es";
const SEEDS = [1234, 777, 211025];
const W = 256;
const P = PRESETS[KEY] as Preset;
const MARKS = P.marks as { draw: { ink: string }[] }[];

function gen(seed: number, scale: number, over: object = {}): Uint8Array {
  PRESETS[KEY] = { ...P, ...over };
  try {
    return generate(KEY, W, W, seed, scale).index;
  } finally {
    PRESETS[KEY] = P;
  }
}
const share = (a: Uint8Array, colors: number[]) =>
  a.reduce((n, v) => n + (colors.includes(v) ? 1 : 0), 0) / a.length;
/** 版の縁の長さ (隣と属否が変わる画素の組の数) */
const edge = (a: Uint8Array, colors: number[]) => {
  const on = (x: number, y: number) => colors.includes(a[(y % W) * W + (x % W)]);
  let n = 0;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) n += +(on(x, y) !== on(x + 1, y)) + +(on(x, y) !== on(x, y + 1));
  return n;
};
const RED = [3, 4, 7];
const OCHRE = [5, 6, 8];

describe("arido75es の指のある塊と重ね刷り", () => {
  it("版ごとの面積が実測に近い (30 シードの平均)", () => {
    const sum = [0, 0, 0, 0];
    for (let seed = 1; seed <= 30; seed++) {
      const a = gen(seed, 1);
      [[0], [2], RED, [...OCHRE, 7]].forEach((c, i) => {
        sum[i] += share(a, c) / 30;
      });
    }
    [0.42, 0.08, 0.24, 0.25].forEach((v, i) => {
      expect(Math.abs(sum[i] - v), `版 ${i}`).toBeLessThan(0.03);
    });
  });

  it("どのシードでも地・黄・緑・赤茶・黄土が残る", () => {
    for (const scale of [0.7, 1])
      for (let seed = 1; seed <= 30; seed++) {
        const a = gen(seed, scale);
        for (const c of [0, 1, 2, 3, 5])
          expect(share(a, [c]), `seed ${seed} / scale ${scale} / 色 ${c}`).toBeGreaterThan(0.01);
      }
  }, 60_000);

  it("指を無くすと、赤茶と黄土の縁が短くなる (12 シードの合計)", () => {
    const stub = MARKS.map((m) => ({
      ...m,
      draw: m.draw.map((d) => (d.ink === "glove" ? { ...d, finger: [0, 0] } : d)),
    }));
    let full = 0;
    let bare = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const a = gen(seed, 1);
      const b = gen(seed, 1, { marks: stub });
      full += edge(a, RED) + edge(a, OCHRE);
      bare += edge(b, RED) + edge(b, OCHRE);
    }
    expect(full / bare).toBeGreaterThan(1.1);
  });

  it("order で黄色を後から置くと、赤茶の下に透ける橙が増える (12 シードの合計)", () => {
    let near = 0;
    let free = 0;
    for (let seed = 1; seed <= 12; seed++) {
      near += share(gen(seed, 1), [4]) / 12;
      free += share(gen(seed, 1, { order: undefined }), [4]) / 12;
    }
    expect(near).toBeGreaterThan(0.05);
    expect(near).toBeGreaterThan(free * 1.2);
  });

  for (const seed of SEEDS) {
    it(`seed ${seed}: 重なりの色は、赤茶の版の形を変えずに塗り分けるだけ`, () => {
      const a = gen(seed, 1, { minFrag: 0 });
      const plain = gen(seed, 1, { minFrag: 0, overprint: [] });
      let moved = 0;
      a.forEach((v, i) => {
        if (RED.includes(v) !== (plain[i] === 3)) moved++;
      });
      expect(moved).toBe(0);
    });
  }

  // 幅の画素が少ない縦長 × 高スケールでは、塊がプレビューの 1 画素より細くなって書き出しとずれる。finest が模様の細かさを抑える
  it("縦長 (1:4) のスケール 10 でも、画面と書き出しが同じ絵になる", () => {
    const ref = { w: 192, h: 768 };
    const diff = () =>
      misplaced(
        generate(KEY, ref.w, ref.h, 777, 10),
        generate(KEY, 1024, 4096, 777, 10, { ref }),
        P.colors.length,
      );
    expect(diff()).toBeLessThan(0.015);
    PRESETS[KEY] = { ...P, finest: undefined };
    try {
      expect(diff()).toBeGreaterThan(0.03);
    } finally {
      PRESETS[KEY] = P;
    }
  }, 60_000);

  testSamePictureMore(KEY);
});
