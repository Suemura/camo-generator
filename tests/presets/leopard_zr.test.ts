// 豹の斑 (genRosettes)。スナップショットが見ない性質を固定する:
//   - 隣の斑とつながらない。隙間に残った地の細片の併合や細すぎる隙間は、一部のシードでだけ斑をつなぐ
//   - 閉じた輪だけが並ばない (大半の斑は切れ目を持つ)
//   - 面積比が実物の範囲にあり、カーキの面でも輪の中は赤茶になる
//   - 低スケール・細長い画像でも崩れない
import { describe, expect, it } from "vitest";
import { generate, genRosettes, PRESETS, rosetteSites } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "leopard_zr";
const P = PRESETS[KEY];
const W = 512;
const [BROWN, KHAKI, SPOT] = [0, 1, 2];

/** トーラス上の 4 近傍連結成分のうち、色 c のものの (隣り合う色ごとの画素数, 含まれる斑の番号) */
function parts(a: Uint8Array, w: number, h: number, c: number, owner?: Int32Array) {
  const seen = new Uint8Array(w * h);
  const out: { near: number[]; owners: Set<number> }[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || a[i] !== c) continue;
    const stack = [i];
    seen[i] = 1;
    const part = { near: [0, 0, 0], owners: new Set<number>() };
    while (stack.length > 0) {
      const p = stack.pop() as number;
      if (owner && owner[p] >= 0) part.owners.add(owner[p]);
      const x = p % w;
      const y = (p - x) / w;
      for (const q of [
        y * w + ((x + 1) % w),
        y * w + ((x + w - 1) % w),
        ((y + 1) % h) * w + x,
        ((y + h - 1) % h) * w + x,
      ]) {
        if (a[q] !== c) part.near[a[q]]++;
        else if (!seen[q]) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    out.push(part);
  }
  return out;
}
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + (v === c ? 1 : 0), 0) / a.length;

describe("leopard_zr の豹の斑", () => {
  // 1 つの塊に含まれる斑の番号を直接数える。塊の数や面積では、1 組だけの接続を見逃す。
  // 512px の ×10 では隙間が 1 画素より細くなり、斑を残す方を採るのでつながる (対象外)
  it("隣の斑と 1 組もつながらない (×1 は 100 シード、×0.7 と ×2 は 20 シード)", () => {
    const owner = new Int32Array(W * W);
    for (const [scale, seeds] of [
      [1, 100],
      [0.7, 20],
      [2, 20],
    ])
      for (let seed = 1; seed <= seeds; seed++) {
        const { index } = genRosettes(W, W, seed, scale, P, { owner });
        const joined = parts(index, W, W, SPOT, owner).filter((s) => s.owners.size > 1);
        expect(
          joined.map((s) => [...s.owners]),
          `seed ${seed} / scale ${scale}`,
        ).toEqual([]);
      }
  }, 120_000);

  it("面積比が実測 (赤茶 0.37〜0.43 / カーキ 0.18 / 斑 0.39〜0.45) の近くに収まる (30 シード)", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { index } = generate(KEY, W, W, seed, 1);
      expect(Math.abs(share(index, BROWN) - 0.38), `seed ${seed}`).toBeLessThan(0.06);
      expect(Math.abs(share(index, KHAKI) - 0.2), `seed ${seed}`).toBeLessThan(0.05);
      expect(Math.abs(share(index, SPOT) - 0.42), `seed ${seed}`).toBeLessThan(0.05);
    }
  }, 30_000);

  it("閉じた輪は少数で、輪の中は大半が赤茶", () => {
    let brown = 0;
    let khaki = 0;
    let sites = 0;
    for (const seed of [1234, 777, 211025]) {
      const { index } = generate(KEY, W, W, seed, 1);
      // 斑だけに囲まれた地の塊 = 閉じた輪の中
      const closed = (c: number, other: number) =>
        parts(index, W, W, c).filter((p) => p.near[other] === 0).length;
      brown += closed(BROWN, KHAKI);
      khaki += closed(KHAKI, BROWN);
      sites += rosetteSites(W, W, seed, 1, P).sites.length;
    }
    expect(brown).toBeGreaterThan(khaki);
    expect((brown + khaki) / sites).toBeLessThan(0.35);
  });

  for (const [w, h, scale] of [
    [512, 512, 0.4],
    [512, 64, 0.4],
    [64, 512, 0.4],
    [1024, 128, 10],
  ])
    it(`${w}×${h} ×${scale}: 3 色が出て、斑が画面を埋め尽くさない`, () => {
      for (const seed of [1234, 777, 211025]) {
        const seen: number[] = [];
        const { index } = generate(KEY, w, h, seed, scale, { progress: (f) => seen.push(f) });
        for (const c of [BROWN, KHAKI, SPOT]) expect(share(index, c)).toBeGreaterThan(0.05);
        expect(share(index, SPOT)).toBeLessThan(0.55);
        expect(seen).toEqual([...seen].sort((a, b) => a - b));
        expect(seen.at(-1)).toBe(1);
      }
    });

  testSamePictureMore(KEY);
});
