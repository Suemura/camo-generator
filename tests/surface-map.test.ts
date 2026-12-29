// 生地の凹凸のマップ: 向き / 端がつながる / 帯の切り方に依らない / 画素数が違っても同じ布 / 写らない寸法では平ら
import { describe, expect, it } from "vitest";
import { CLOTH_ROUGHNESS, CLOTHS, clothMapMm, clothNormalMap } from "../src/lib/cloth";
import { FABRIC_OFF, type FabricSettings } from "../src/lib/fabric";
import { hasSurface, type SurfaceMap, surfacePainter } from "../src/lib/surface-map";

const cloth = (i: number, p: Partial<FabricSettings> = {}) => ({
  ...FABRIC_OFF,
  cloth: i + 1,
  ...p,
});
const draw = (
  map: SurfaceMap,
  w: number,
  h: number,
  settings: FabricSettings,
  tile = { w: 100, h: 100 },
) => surfacePainter(map, w, h, { settings, tile, seed: 7 })(0, h);

/** 1 チャンネルどうしの相関 */
function correlation(a: ArrayLike<number>, b: ArrayLike<number>) {
  const n = a.length;
  let [ma, mb] = [0, 0];
  for (let i = 0; i < n; i++) {
    ma += a[i] / n;
    mb += b[i] / n;
  }
  let [ab, aa, bb] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const [p, q] = [a[i] - ma, b[i] - mb];
    ab += p * q;
    aa += p * p;
    bb += q * q;
  }
  return ab / Math.sqrt(aa * bb);
}
const channel = (a: Uint8ClampedArray, c: number) => a.filter((_, i) => i % 4 === c);

describe.each(CLOTHS.map((kind, i) => [kind, i] as const))("生地のマップ %s", (kind, i) => {
  // 3D 表示で向きを確かめてある法線マップを基準にする
  it("3D 表示の法線マップと同じ向き・同じ強さで、DirectX は緑だけが逆になる", () => {
    const n = 1024;
    const tile = clothMapMm(kind, 6);
    const gl = draw("normal-gl", n, n, cloth(i), tile);
    const dx = draw("normal-dx", n, n, cloth(i), tile);
    const scene = clothNormalMap(kind, 6, n);
    for (const c of [0, 1]) {
      const [a, b] = [channel(gl, c), channel(scene, c)];
      expect(correlation(a, b), `ch${c}`).toBeGreaterThan(0.85);
      const swing = (v: ArrayLike<number>) => {
        let sum = 0;
        for (let k = 0; k < v.length; k++) sum += (v[k] - 127.5) ** 2 / v.length;
        return Math.sqrt(sum);
      };
      expect(swing(a) / swing(b)).toBeGreaterThan(0.75);
      expect(swing(a) / swing(b)).toBeLessThan(1.25);
    }
    for (let o = 0; o < gl.length; o += 4) {
      if (gl[o] !== dx[o] || gl[o + 2] !== dx[o + 2]) throw new Error("赤か青が違う");
      if (Math.abs(gl[o + 1] + dx[o + 1] - 255) > 1) throw new Error("緑が逆でない");
    }
  });

  it("法線の長さが 1 で、不透明", () => {
    const a = draw("normal-gl", 256, 200, cloth(i, { relief: 100 }));
    for (let o = 0; o < a.length; o += 4) {
      const len = Math.hypot(a[o] / 127.5 - 1, a[o + 1] / 127.5 - 1, a[o + 2] / 127.5 - 1);
      if (Math.abs(len - 1) > 0.02 || a[o + 3] !== 255) throw new Error(`${o}: ${len}`);
    }
  });

  it.each(["normal-gl", "roughness"] as const)("%s: 帯に分けても同じで、端がつながる", (map) => {
    const [w, h] = [512, 400];
    const layer = { settings: cloth(i), tile: { w: 133, h: 104 }, seed: 7 }; // 周期で割り切れない寸法
    const a = surfacePainter(map, w, h, layer)(0, h);
    const p = surfacePainter(map, w, h, layer);
    for (let y = 0; y < h; y += 37) {
      const n = Math.min(37, h - y);
      expect(p(y, n)).toEqual(a.subarray(y * w * 4, (y + n) * w * 4));
    }
    const step = (p: number, q: number, column: boolean) => {
      const n = column ? h : w;
      let d = 0;
      for (let k = 0; k < n; k++) {
        const at = (v: number) => (column ? k * w + v : v * w + k) * 4;
        for (const c of [0, 1]) d += Math.abs(a[at(p) + c] - a[at(q) + c]);
      }
      return d;
    };
    for (const [n, column] of [
      [w, true],
      [h, false],
    ] as const) {
      const inner = Array.from({ length: n - 1 }, (_, k) => step(k, k + 1, column));
      expect(step(n - 1, 0, column)).toBeLessThanOrEqual(Math.max(...inner) * 1.05);
    }
  });

  it("大きく書き出して縮めると、小さく書き出したものと揃う", () => {
    const n = 384;
    const small = channel(draw("normal-gl", n, n, cloth(i)), 0);
    const big = channel(draw("normal-gl", n * 3, n * 3, cloth(i)), 0);
    const down = new Float32Array(n * n);
    for (let y = 0; y < n * 3; y++) {
      for (let x = 0; x < n * 3; x++) {
        down[Math.floor(y / 3) * n + Math.floor(x / 3)] += big[y * n * 3 + x] / 9;
      }
    }
    expect(correlation(small, down)).toBeGreaterThan(0.9);
  });

  it("ラフネスは 3D 表示の粗さを中心に、糸の山で低くなる", () => {
    const rough = channel(draw("roughness", 512, 512, cloth(i), { w: 50, h: 50 }), 0);
    const mean = rough.reduce((s, v) => s + v, 0) / rough.length / 255;
    expect(Math.abs(mean - CLOTH_ROUGHNESS[kind])).toBeLessThan(0.05);
    expect(new Set(rough).size).toBeGreaterThan(4);
  });
});

it("糸が写らない寸法と、凹凸 0% では平らになる", () => {
  const flat = [128, 128, 255, 255];
  for (const a of [
    draw("normal-gl", 64, 64, cloth(1), { w: 3000, h: 3000 }),
    draw("normal-dx", 64, 64, cloth(1, { relief: 0 })),
  ]) {
    for (let o = 0; o < a.length; o++) if (a[o] !== flat[o % 4]) throw new Error(`${o}: ${a[o]}`);
  }
});

it("生地を選び、凹凸が 0 より大きいときだけ書き出せる", () => {
  expect(hasSurface(FABRIC_OFF)).toBe(false);
  expect(hasSurface(cloth(0, { relief: 0 }))).toBe(false);
  expect(hasSurface({ ...FABRIC_OFF, ripstop: 50, weave: 50 })).toBe(false);
  expect(hasSurface(cloth(0))).toBe(true);
});
