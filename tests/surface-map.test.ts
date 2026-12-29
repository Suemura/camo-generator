// 生地の凹凸のマップ: 向き / 端がつながる / 帯の切り方に依らない / 画素数が違っても同じ布 / 写らない寸法では平ら
import { describe, expect, it } from "vitest";
import { CLOTH_ROUGHNESS, CLOTHS, clothMapMm, clothNormalMap, LIGHT } from "../src/lib/cloth";
import { FABRIC_OFF, type FabricSettings, fabricPainter, flatLayer } from "../src/lib/fabric";
import { hasSurface, type SurfaceMap, surfacePainter } from "../src/lib/surface-map";
import { WEARS } from "../src/lib/wear";
import { WRINKLES } from "../src/lib/wrinkle";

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

const EXTRA: [string, Partial<FabricSettings>][] = [
  ...WEARS.map((k, i): [string, Partial<FabricSettings>] => [k, { wear: i + 1 }]),
  ...WRINKLES.map((k, i): [string, Partial<FabricSettings>] => [k, { wrinkle: i + 1 }]),
];
describe.each(EXTRA)("使い込みとしわのマップ %s", (name, p) => {
  const settings = { ...FABRIC_OFF, ...p };
  const tile = { w: 233, h: 182 }; // 升目で割り切れない寸法

  it("帯に分けても同じで、端がつながる", () => {
    const [w, h] = [512, 400];
    const layer = { settings: { ...settings, cloth: 1 }, tile, seed: 7 };
    const a = surfacePainter("normal-gl", w, h, layer)(0, h);
    const p = surfacePainter("normal-gl", w, h, layer);
    for (let y = 0; y < h; y += 37) {
      const n = Math.min(37, h - y);
      expect(p(y, n)).toEqual(a.subarray(y * w * 4, (y + n) * w * 4));
    }
    const only = surfacePainter("normal-gl", w, h, { settings, tile, seed: 7 })(0, h);
    const step = (p: number, q: number, column: boolean) => {
      let d = 0;
      for (let k = 0; k < (column ? h : w); k++) {
        const at = (v: number) => (column ? k * w + v : v * w + k) * 4;
        for (const c of [0, 1]) d += Math.abs(only[at(p) + c] - only[at(q) + c]);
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

  // 陰影は左上からの光で付けている。同じ光をマップに当てて、向きと位置が揃うことを確かめる
  it("画面の陰影と同じ場所が、同じ向きに盛り上がる", () => {
    const n = 512;
    const layer = { settings, tile, seed: 7 };
    const map = draw("normal-gl", n, n, settings, tile);
    const lit = new Float32Array(n * n);
    const shade = new Float32Array(n * n);
    const grey = () => new Uint8ClampedArray(n * n * 4).fill(128);
    const [full, flat] = [grey(), grey()];
    fabricPainter(n, n, layer)(full);
    fabricPainter(n, n, flatLayer(layer))(flat);
    let varied = 0;
    for (let i = 0; i < n * n; i++) {
      const at = (c: number) => map[i * 4 + c] / 127.5 - 1;
      // LIGHT は画像の下が +y。OpenGL 方式の緑は上が +y
      lit[i] = at(0) * LIGHT[0] - at(1) * LIGHT[1] + at(2) * LIGHT[2];
      shade[i] = full[i * 4] - flat[i * 4];
      if (Math.abs(at(0)) + Math.abs(at(1)) > 0.03) varied++;
    }
    expect(varied / (n * n)).toBeGreaterThan(0.01);
    expect(correlation(lit, shade)).toBeGreaterThan(name === "rain" ? 0.4 : 0.7);
  });
});

it("雨の粒は滑らかに、乾いた泥はつや消しになる", () => {
  const range = (wear: number) => {
    const v = channel(draw("roughness", 512, 512, cloth(6, { wear })), 0); // キルティング 0.6
    return [v.reduce((m, x) => Math.min(m, x)), v.reduce((m, x) => Math.max(m, x))].map(
      (x) => x / 255,
    );
  };
  expect(range(4)[0]).toBeLessThan(0.15);
  expect(range(3)[1]).toBeGreaterThan(0.9);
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

it("生地・使い込み・しわのどれかが 0 より大きいときだけ書き出せる", () => {
  expect(hasSurface(FABRIC_OFF)).toBe(false);
  expect(hasSurface(cloth(0, { relief: 0 }))).toBe(false);
  expect(hasSurface({ ...FABRIC_OFF, ripstop: 50, weave: 50 })).toBe(false);
  expect(hasSurface({ ...FABRIC_OFF, wear: 3, worn: 0 })).toBe(false);
  for (const p of [{ cloth: 1 }, { wear: 3 }, { wrinkle: 1 }]) {
    expect(hasSurface({ ...FABRIC_OFF, ...p })).toBe(true);
  }
});
