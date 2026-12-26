// 炎の縁 (genLayered の flame)。スナップショットが見ない性質を固定する:
//   - 歯は縁のどの向きからも外へ出て、切れ込みは内へ入る。滑らかな縁が長く残らない
//   - 歯の間隔と長さが不揃いで、等間隔の鋸歯にならない
//   - 5 色の面積比が実測に追従する
import { describe, expect, it } from "vitest";
import {
  flameTeeth,
  generate,
  genLayered,
  mulberry32,
  PRESETS,
  type Preset,
} from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

type Flame = Parameters<typeof flameTeeth>[1];
type Mark = { color: number; flame?: Flame; avoid?: number };
const KEY = "saegezahn76";
const W = 256;
const P = PRESETS[KEY] as Preset & { marks: Mark[] };
const FLAME = P.marks[0].flame as Flame;

/** 版 m だけを描いた絵 */
const single = (m: number, seed: number, scale: number, flame?: Flame) =>
  genLayered(W, W, seed, scale, {
    ...P,
    minFrag: 0,
    marks: [{ ...P.marks[m], avoid: undefined, flame }],
  }).index;
const cv = (a: number[]) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) / m;
};

describe("flameTeeth", () => {
  // y = 0 を右から左へ進む直線。外側は (dy, -dx) = y の正の側
  const line: [number, number][] = [
    [6000, 0],
    [0, 0],
  ];
  const all = flameTeeth(line, { ...FLAME, fork: 0 }, mulberry32(7), () => true);
  const teeth = all.filter(([sign]) => sign > 0).map(([, c]) => c);

  it("歯は外へ、切れ込みは内へ伸び、先端ほど細い", () => {
    expect(teeth.length).toBeGreaterThan(200);
    for (const [sign, c] of all) {
      const tip = c[c.length - 1];
      expect(tip[1] * sign).toBeGreaterThan(3);
      expect(tip[2]).toBeLessThan(1);
      expect(c[0][2]).toBeGreaterThan(4);
    }
  });
  it("間隔・長さ・傾きが不揃いで、曲がる向きも両方ある", () => {
    const gaps = teeth.slice(1).map((c, i) => Math.abs(c[0][0] - teeth[i][0][0]));
    expect(cv(gaps)).toBeGreaterThan(0.18);
    expect(cv(teeth.map((c) => c[c.length - 1][1]))).toBeGreaterThan(0.2);
    const bend = teeth.map((c) => c[c.length - 1][3] - c[0][3]);
    for (const side of [1, -1])
      expect(bend.filter((b) => b * side > 0.3).length / bend.length).toBeGreaterThan(0.2);
  });
  it("歯先を置けない所では縮めるか、置かない。2 股の枝も同じ", () => {
    const room = (_: number, y: number) => Math.abs(y) < 25;
    for (const [, c] of flameTeeth(line, { ...FLAME, fork: 1 }, mulberry32(7), room)) {
      const [x, y, , a] = c[c.length - 1];
      expect(room(x, y + Math.sin(a) * 6)).toBe(true);
    }
    expect(flameTeeth(line, FLAME, mulberry32(7), () => false)).toEqual([]);
  });
});

describe("saegezahn76 の炎の縁", () => {
  it("塊の上下左右どの縁にも歯と切れ込みができる (60 シード)", () => {
    let edges = 0;
    let cuts = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const m = seed % P.marks.length;
      const off = single(m, seed, 1);
      const on = single(m, seed, 1, FLAME);
      // 元の縁から外へ 5px まで歯が届く割合を向きごとに、内へ 2px まで切れ込みが届く割合を全周で数える
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].forEach(([dx, dy], dir) => {
        const at = (a: Uint8Array, x: number, y: number) =>
          a[((y + W) % W) * W + ((x + W) % W)] > 0;
        let edge = 0;
        let out = 0;
        for (let y = 0; y < W; y++)
          for (let x = 0; x < W; x++) {
            if (!at(off, x, y) || at(off, x + dx, y + dy)) continue;
            edge++;
            if (!at(off, x + 5 * dx, y + 5 * dy) && at(on, x + 5 * dx, y + 5 * dy)) out++;
            if (at(off, x - 2 * dx, y - 2 * dy) && !at(on, x - 2 * dx, y - 2 * dy)) cuts++;
          }
        edges += edge;
        if (edge < 60) return;
        expect(out / edge, `歯 seed ${seed} / 版 ${m} / 向き ${dir}`).toBeGreaterThan(0.2);
      });
    }
    expect(cuts / edges).toBeGreaterThan(0.03);
  }, 60_000);

  it("面積比の平均が実測 (暗い灰 0.29 / 灰緑 0.17 / 緑 0.32 / 紺 0.15 / 赤茶 0.08) に近い", () => {
    const want = [0.29, 0.17, 0.32, 0.15, 0.08];
    for (const scale of [0.7, 1, 2]) {
      const sum = want.map(() => 0);
      const n = 20;
      for (let seed = 1; seed <= n; seed++)
        for (const v of generate(KEY, W, W, seed, scale).index) sum[v] += 1 / (n * W * W);
      want.forEach((v, c) => {
        expect(Math.abs(sum[c] - v), `scale ${scale} 色 ${c}`).toBeLessThan(0.08);
      });
    }
  }, 60_000);

  it("歯が 1〜2px になる高スケールの小さい画像でも、縁の荒れが残る", () => {
    const scale = 5; // 256px の ×5 は 512px の ×10 と同じ粗さの格子
    for (const m of P.marks.keys()) {
      const off = single(m, 1234, scale);
      const on = single(m, 1234, scale, FLAME);
      const changed = on.reduce((n, v, i) => n + (v === off[i] ? 0 : 1), 0);
      expect(changed / off.filter((v) => v > 0).length, `版 ${m}`).toBeGreaterThan(0.1);
    }
  });

  testSamePictureMore(KEY);
});
