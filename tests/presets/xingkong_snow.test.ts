// 弾ける斑の不揃いな飛沫 (genBurst の clump / pale) の不変条件
import { describe, expect, it } from "vitest";
import { genBurst, generate, PRESETS } from "../../src/core/camo.js";
import { libraryByHex } from "../../src/data/palette";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "xingkong_snow";
const P = PRESETS[KEY];
const SEEDS = [1234, 777, 211025];
const share = (a: Uint8Array) => a.reduce((n, v) => n + v, 0) / a.length;

/** 半径 r の窓の塗った割合の最大。端はつながっているものとして数える */
function densest(index: Uint8Array, n: number, r: number): number {
  let best = 0;
  for (let y = 0; y < n; y += 6)
    for (let x = 0; x < n; x += 6) {
      let c = 0;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) c += index[((y + j + n) % n) * n + ((x + i + n) % n)];
      best = Math.max(best, c / (2 * r + 1) ** 2);
    }
  return best;
}

describe("21 式 雪地 (不揃いな飛沫)", () => {
  it.each([
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [1024, 256, 1],
    [256, 1024, 0.7],
  ])("%i×%i ×%f: どのシードでも塗る面積は 0.11〜0.18", (w, h, scale) => {
    for (let seed = 1; seed <= 20; seed++) {
      const a = share(generate(KEY, w, h, seed * 37, scale).index);
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.11);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.18);
    }
  });

  it("極端に細長いキャンバスを小さいスケールで出しても、地が残る", () => {
    // 粒が数百個しか入らず、塗る面積はシードで振れる。斑で埋まらないことだけを見る
    for (let seed = 1; seed <= 20; seed++) {
      const { index } = generate(KEY, 4096, 64, seed * 37, 0.4);
      const a = share(index);
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.01);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.25);
    }
  });

  it.each([0.4, 2, 10])("×%f: 画面と書き出しが同じ絵になる", (scale) => {
    for (const seed of SEEDS) expectSamePicture(KEY, scale, seed);
  });

  it("clump は塗る面積を変えずに、粒を大きさの不揃いな飛沫にまとめる", () => {
    const n = 512;
    const pieces = (index: Uint8Array) => {
      const seen = new Uint8Array(index.length);
      const size: number[] = [];
      for (let s = 0; s < index.length; s++) {
        if (!index[s] || seen[s]) continue;
        const todo = [s];
        seen[s] = 1;
        let c = 0;
        for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
          c++;
          const [x, y] = [i % n, Math.floor(i / n)];
          for (const [a, b] of [
            [x + 1, y],
            [x - 1, y],
            [x, y + 1],
            [x, y - 1],
          ]) {
            const q = b * n + a;
            if (a < 0 || b < 0 || a >= n || b >= n || !index[q] || seen[q]) continue;
            seen[q] = 1;
            todo.push(q);
          }
        }
        size.push(c);
      }
      return size;
    };
    // 芯の塊を除くため、薄い斑だけにする
    const flat = { ...P, pale: [1, 0.3] };
    for (const seed of SEEDS) {
      const on = genBurst(n, n, seed, 1, flat).index;
      const off = genBurst(n, n, seed, 1, { ...flat, clump: undefined }).index;
      expect(Math.abs(share(on) - share(off))).toBeLessThan(0.04);
      const big = (a: Uint8Array) => pieces(a).filter((c) => c > 60).length;
      expect(big(on), `seed ${seed}`).toBeGreaterThan(big(off) * 2);
    }
  });

  it("芯のある斑と無い斑が、どのシードでも両方できる", () => {
    const n = 512;
    for (let seed = 1; seed <= 12; seed++) {
      // 全部を薄くしたときより濃い所がある = 芯のある斑が残っている
      const mixed = generate(KEY, n, n, seed * 37, 1).index;
      expect(densest(mixed, n, 9), `seed ${seed * 37}`).toBeGreaterThan(0.85);
      // 全部に芯を作ったときと絵が違う = 薄い斑がある
      const all = genBurst(n, n, seed * 37, 1, { ...P, pale: undefined }).index;
      expect(mixed).not.toEqual(all);
    }
  });

  it("どの色も、カラーライブラリで自分の迷彩の色として引ける", () => {
    for (const c of P.colors)
      expect(libraryByHex(c.hex)?.id, c.name).toMatch(new RegExp(`^${KEY}-`));
  });
});
