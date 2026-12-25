// 弾ける斑 (genBurst) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - シード・縦横比・スケールによらず塗る面積がそろう (斑が消えたり、地が埋まったりしない)
//   - 画面と書き出しで同じ絵になる / 上下左右がつながる
//   - 芯は塗りつぶしで、粒は芯から外へ向かう筋に並ぶ
import { describe, expect, it } from "vitest";
import { type GenResult, genBurst, generate, PRESETS } from "../../src/core/camo.js";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "schneetarn_bw";
const P = PRESETS[KEY];
const share = (g: GenResult) => g.index.reduce((a, v) => a + v, 0) / g.index.length;

describe("genBurst (連邦軍 Schneetarn)", () => {
  it.each([
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [1024, 256, 1],
    [256, 1024, 0.7],
    [1024, 64, 1],
    [1024, 64, 0.4],
    [4096, 64, 1],
    [4096, 64, 0.4],
  ])("%i×%i ×%f: どのシードでも塗る面積は 0.19〜0.225", (w, h, scale) => {
    for (let seed = 1; seed <= 20; seed++) {
      const a = share(generate(KEY, w, h, seed * 37, scale));
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.19);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.225);
    }
  });

  it("横長の書き出し (8192×512) を小さいスケールで出しても、地が残る", () => {
    // 斑の数を縦横比だけで決めると、狭い図案に斑を詰め込みすぎて地が埋まる
    for (const seed of [1234, 777]) {
      const a = share(generate(KEY, 8192, 512, seed, 0.4, { ref: { w: 1024, h: 64 } }));
      expect(a, `seed ${seed}`).toBeGreaterThan(0.18);
      expect(a, `seed ${seed}`).toBeLessThan(0.23);
    }
  });

  it.each([0.4, 2, 10])("×%f: 画面と書き出しが同じ絵になる", (scale) => {
    for (const seed of [1234, 777]) expectSamePicture(KEY, scale, seed);
  });

  it("キャンバスの画素数が違っても、斑の配置は変わらない", () => {
    // 粒の間隔の下限が変わっても、配置の乱数の列がずれないこと。16×16 に区切った濃さで比べる
    const tiles = (size: number) => {
      const { index } = generate(KEY, size, size, 1234, 1);
      const t = new Float32Array(256);
      const c = size / 16;
      for (let i = 0; i < index.length; i++)
        t[Math.floor(Math.floor(i / size) / c) * 16 + Math.floor((i % size) / c)] +=
          index[i] / (c * c);
      return t;
    };
    const a = tiles(256);
    const b = tiles(1024);
    expect(a.reduce((m, v, i) => m + Math.abs(v - b[i]), 0) / 256).toBeLessThan(0.03);
  });

  it("端をまたぐ境界の数が、内側の列・行と変わらない", () => {
    const S = 512;
    for (const seed of [1234, 777, 211025]) {
      const { index: a } = generate(KEY, S, S, seed, 1);
      const cols = (x0: number, x1: number) => {
        let n = 0;
        for (let y = 0; y < S; y++) if (a[y * S + x0] !== a[y * S + x1]) n++;
        return n;
      };
      const rows = (y0: number, y1: number) => {
        let n = 0;
        for (let x = 0; x < S; x++) if (a[y0 * S + x] !== a[y1 * S + x]) n++;
        return n;
      };
      const inner = (f: (p: number, q: number) => number) =>
        Math.max(...Array.from({ length: S - 1 }, (_, i) => f(i, i + 1)));
      expect(cols(S - 1, 0)).toBeLessThanOrEqual(inner(cols));
      expect(rows(S - 1, 0)).toBeLessThanOrEqual(inner(rows));
    }
  });

  it("芯は塗りつぶし、その外で粒が芯から外へ向かう筋に並ぶ", () => {
    const S = 600;
    const streak = P.streak as Record<string, number>;
    // 芯 1 個の斑を、重心のまわりの極座標で見る。向きごとの濃さのばらつきは、筋があるほど大きい
    const spread = (seed: number, amp: number) => {
      const one = { ...P, lobes: { ...(P.lobes as object), n: [1, 1] }, per: S * S * 4 };
      const { index } = genBurst(S, S, seed, 1, { ...one, streak: { ...streak, amp, tuft: 1e9 } });
      const mean = (axis: (i: number) => number) => {
        let c = 0;
        let s = 0;
        for (let i = 0; i < index.length; i++)
          if (index[i]) {
            c += Math.cos((axis(i) * 2 * Math.PI) / S);
            s += Math.sin((axis(i) * 2 * Math.PI) / S);
          }
        return (Math.atan2(s, c) * S) / (2 * Math.PI);
      };
      const cx = mean((i) => i % S);
      const cy = mean((i) => Math.floor(i / S));
      const ink = (r: number, a: number) => {
        const x = Math.round(cx + r * Math.cos(a) + S * 2) % S;
        const y = Math.round(cy + r * Math.sin(a) + S * 2) % S;
        return index[y * S + x];
      };
      let reach = 0;
      while (reach < S / 2 && [0, 1, 2, 3, 4, 5].some((a) => ink(reach, a))) reach++;
      const N = 360;
      const rays = Array.from({ length: N }, (_, k) => {
        let n = 0;
        for (let r = reach * 0.6; r < reach * 0.85; r++) n += ink(r, (k * 2 * Math.PI) / N);
        return n / (reach * 0.25);
      });
      // 隣どうしの差で見て、斑のゆるい歪みを除く
      const diff = rays.map((v, k) => Math.abs(v - rays[(k + 4) % N]));
      expect(ink(0, 0)).toBe(1);
      return diff.reduce((a, v) => a + v, 0) / N;
    };
    for (const seed of [1234, 777, 211025])
      expect(spread(seed, streak.amp)).toBeGreaterThan(spread(seed, 0) * 1.15);
  });

  it("progress の有無で index が変わらず、進捗は単調増加で 1 に達する", () => {
    const seen: number[] = [];
    const a = generate(KEY, 512, 512, 777, 1).index;
    const b = generate(KEY, 512, 512, 777, 1, { progress: (f) => seen.push(f) }).index;
    expect(b).toEqual(a);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
  });
});
