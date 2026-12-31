import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  crumpleNormalMap,
  fitDistance,
  loopPileMaps,
  MODELS_3D,
  PACKED_MODELS,
  panelSphere,
  patternScale,
  SPHERE_D_MM,
  scale2x,
  textureRepeat,
  tileSizeMm,
  toMm,
  UV_UNIT_MM,
} from "../src/lib/preview3d-math";

describe("toMm", () => {
  it("単位換算", () => {
    expect(toMm(300, "mm", 300)).toBe(300);
    expect(toMm(12, "in", 300)).toBeCloseTo(304.8);
    expect(toMm(1024, "px", 300)).toBeCloseTo(86.7, 1);
  });
});

describe("tileSizeMm", () => {
  it("px は長辺 300mm で比率維持", () => {
    expect(tileSizeMm({ w: 1024, h: 1024, unit: "px", dpi: 300 })).toEqual({ w: 300, h: 300 });
    expect(tileSizeMm({ w: 2048, h: 1024, unit: "px", dpi: 300 })).toEqual({ w: 300, h: 150 });
  });
  it("mm / in は物理寸法そのまま", () => {
    expect(tileSizeMm({ w: 210, h: 297, unit: "mm", dpi: 300 })).toEqual({ w: 210, h: 297 });
    const r = tileSizeMm({ w: 10, h: 5, unit: "in", dpi: 72 });
    expect(r.w).toBeCloseTo(254);
    expect(r.h).toBeCloseTo(127);
  });
});

describe("textureRepeat", () => {
  it("生地 1m あたりの枚数", () => {
    expect(textureRepeat({ w: 250, h: 500 })).toEqual({ x: 4, y: 2 });
  });
  it("1m を超える大タイルは 1 未満", () => {
    expect(textureRepeat({ w: 1250, h: 1000 })).toEqual({ x: 0.8, y: 1 });
  });
  it("タイル 0 / NaN でも有限値", () => {
    expect(textureRepeat({ w: 0, h: Number.NaN })).toEqual({ x: 1, y: 1 });
  });
  it("極端値は clamp", () => {
    expect(textureRepeat({ w: 0.001, h: 1e9 })).toEqual({ x: 200, y: 0.05 });
  });
});

describe("patternScale", () => {
  it("塗装する車両だけ柄を拡大し、生地で作るモデルは実寸のまま", () => {
    for (const m of MODELS_3D) {
      if (m === "vehicle") expect(patternScale(m)).toBeGreaterThan(1);
      else expect(patternScale(m)).toBe(1);
    }
  });
});

describe("fitDistance", () => {
  it("縦長の画面では水平画角に合わせて離れる", () => {
    expect(fitDistance(100, 28, 0.5)).toBeGreaterThan(fitDistance(100, 28, 1));
  });
  it("横長では垂直画角が効き、それ以上は変わらない", () => {
    expect(fitDistance(100, 28, 2)).toBeCloseTo(fitDistance(100, 28, 1));
    expect(fitDistance(100, 60, 1)).toBeCloseTo(200);
  });
});

describe("scale2x", () => {
  const at = (r: { w: number; index: Uint8Array }, x: number, y: number) => r.index[y * r.w + x];

  it("配置を変えず、元にある色番号だけを使う", () => {
    const w = 6;
    const h = 5;
    const index = Uint8Array.from({ length: w * h }, (_, i) => (i * 7 + (i >> 2)) % 4);
    const r = scale2x({ w, h, index });
    expect([r.w, r.h, r.index.length]).toEqual([12, 10, 120]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const near = [
          index[y * w + x],
          index[((y + h - 1) % h) * w + x],
          index[((y + 1) % h) * w + x],
          index[y * w + ((x + w - 1) % w)],
          index[y * w + ((x + 1) % w)],
        ];
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ])
          expect(near).toContain(at(r, x * 2 + i, y * 2 + j));
      }
  });

  it("斜めの段差は細かくし、縦横の直線と孤立点は変えない", () => {
    const n = 8;
    const make = (f: (x: number, y: number) => boolean) =>
      Uint8Array.from({ length: n * n }, (_, i) => +f(i % n, (i / n) | 0));
    const diag = scale2x({ w: n, h: n, index: make((x, y) => x > y) });
    expect(at(diag, 8, 7)).toBe(0); // 元は 1 の画素の角が削れる
    expect(at(diag, 7, 6)).toBe(1); // 元は 0 の画素の角が埋まる
    for (const f of [
      (x: number) => x > 3,
      (_: number, y: number) => y > 3,
      (x: number, y: number) => x === 3 && y === 3,
    ]) {
      const r = scale2x({ w: n, h: n, index: make(f) });
      for (let y = 0; y < n * 2; y++)
        for (let x = 0; x < n * 2; x++) expect(at(r, x, y)).toBe(+f(x >> 1, y >> 1));
    }
  });

  it("端は反対側とつながる", () => {
    const n = 6;
    const index = Uint8Array.from({ length: n * n }, (_, i) => +((i % n) + ((i / n) | 0) > 5));
    const roll = Uint8Array.from(
      { length: n * n },
      (_, i) => index[((i / n) | 0) * n + ((i + 1) % n)],
    );
    const a = scale2x({ w: n, h: n, index });
    const b = scale2x({ w: n, h: n, index: roll });
    for (let y = 0; y < n * 2; y++)
      for (let x = 0; x < n * 2; x++) expect(at(b, x, y)).toBe(at(a, (x + 2) % (n * 2), y));
  });
});

describe("crumpleNormalMap", () => {
  it("決定的で、単位法線になっている", () => {
    const a = crumpleNormalMap(64);
    expect(crumpleNormalMap(64)).toEqual(a);
    for (let i = 0; i < a.length; i += 4) {
      const n = [a[i], a[i + 1], a[i + 2]].map((v) => v / 127.5 - 1);
      expect(Math.hypot(...n)).toBeCloseTo(1, 1);
      expect(n[2]).toBeGreaterThan(0);
    }
  });
});

describe("loopPileMaps", () => {
  it("決定的で、法線は長さ 1・表向き、糸と隙間の明暗がある", () => {
    const a = loopPileMaps(64);
    expect(loopPileMaps(64)).toEqual(a);
    let lo = 255;
    let hi = 0;
    for (let i = 0; i < a.normal.length; i += 4) {
      const n = [0, 1, 2].map((k) => a.normal[i + k] / 127.5 - 1);
      expect(Math.hypot(...n)).toBeCloseTo(1, 1);
      expect(n[2]).toBeGreaterThan(0);
      lo = Math.min(lo, a.shade[i]);
      hi = Math.max(hi, a.shade[i]);
    }
    expect(hi - lo).toBeGreaterThan(60);
  });
});

describe("panelSphere", () => {
  const s = panelSphere(SPHERE_D_MM, 32);
  const at = (a: Float32Array, n: number, i: number) => Array.from(a.subarray(i * n, i * n + n));
  const sub = (a: number[], b: number[]) => a.map((x, k) => x - b[k]);
  const cross = (a: number[], b: number[]) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a: number[], b: number[]) => a.reduce((t, x, k) => t + x * b[k], 0);

  it("どこでも柄が実寸に近く、つぶれも裏返りもない (極も含む)", () => {
    let area = 0;
    for (let t = 0; t < s.index.length; t += 3) {
      const [i, j, k] = s.index.slice(t, t + 3);
      const p = at(s.position, 3, i);
      const e1 = sub(at(s.position, 3, j), p);
      const e2 = sub(at(s.position, 3, k), p);
      const n = cross(e1, e2);
      expect(dot(n, p)).toBeGreaterThan(0); // 面は外向き
      const u = at(s.uv, 2, i);
      const f1 = sub(at(s.uv, 2, j), u).map((x) => x * UV_UNIT_MM);
      const f2 = sub(at(s.uv, 2, k), u).map((x) => x * UV_UNIT_MM);
      const flat = f1[0] * f2[1] - f1[1] * f2[0];
      expect(flat).toBeGreaterThan(0); // 柄は鏡像にならない
      area += Math.hypot(...n) / 2;
      // 生地 → 球面の写像の特異値 = 柄の伸び縮みの倍率
      const du = e1.map((x, m) => (x * f2[1] - e2[m] * f1[1]) / flat);
      const dv = e1.map((x, m) => (e2[m] * f1[0] - x * f2[0]) / flat);
      const [a, b, c] = [dot(du, du), dot(du, dv), dot(dv, dv)];
      const w = Math.hypot((a - c) / 2, b);
      expect(Math.sqrt((a + c) / 2 + w)).toBeLessThan(1.03); // 1 を超える分は三角形で割った誤差
      expect(Math.sqrt((a + c) / 2 - w)).toBeGreaterThan(0.83);
    }
    // 6 枚で隙間なく球を覆う
    expect(area / (Math.PI * SPHERE_D_MM ** 2)).toBeCloseTo(1, 1);
  });
});

// tools/3d の生成物が実行時の前提 (マテリアル名・実寸 UV・AO) を満たしているか
describe("public/3d/*.glb", () => {
  const COMP = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 } as const;
  for (const model of MODELS_3D.filter((m) => m !== "sphere")) {
    it(model, () => {
      const packed = PACKED_MODELS.includes(model);
      const file = readFileSync(
        new URL(`../public/3d/${model}.${packed ? "glbz" : "glb"}`, import.meta.url),
      );
      const buf = packed ? gunzipSync(file) : file;
      expect(buf.toString("latin1", 0, 4)).toBe("glTF");
      expect(buf.readUInt32LE(8)).toBe(buf.length);
      const jl = buf.readUInt32LE(12);
      const doc = JSON.parse(buf.toString("utf8", 20, 20 + jl));
      const bin = buf.subarray(28 + jl);
      const names = doc.materials.map((m: { name: string }) => m.name);
      // 迷彩を貼る素材。車両は布ではなく塗装
      const printed = model === "vehicle" ? "body" : "camo";
      expect(names).toContain(printed);
      for (const n of names)
        expect([
          "camo",
          "webbing",
          "lining",
          "thread",
          "buckle",
          "plastic",
          "metal",
          "hardware",
          "knit",
          "loop",
          "rubber",
          "lens",
          "leather",
          "nylon",
          "ribknit",
          "paint",
          "polymer",
          "hypalon",
          "pmag",
          "window",
          "brass",
          "follower",
          "spring",
          "shroud",
          "cord",
          "glove",
          "sole",
          "mannequin",
          "body",
          "enamel",
          "tire",
          "glass",
          "headlamp",
          "amber",
          "redlamp",
        ]).toContain(n);
      const read = (i: number, k: number, n: number) => {
        const a = doc.accessors[i];
        const v = doc.bufferViews[a.bufferView];
        const size = COMP[a.componentType as keyof typeof COMP];
        const o = v.byteOffset + k * (v.byteStride ?? size) + n * size;
        if (a.componentType === 5126) return bin.readFloatLE(o);
        if (a.componentType === 5122) return bin.readInt16LE(o);
        return a.componentType === 5125 ? bin.readUInt32LE(o) : bin.readUInt16LE(o);
      };
      const scale = doc.nodes[0].scale[0];
      const camo = doc.meshes[0].primitives[names.indexOf(printed)];
      expect(Object.keys(camo.attributes).sort()).toEqual([
        "COLOR_0",
        "NORMAL",
        "POSITION",
        "TEXCOORD_0",
      ]);
      // UV 1.0 = 1m: 三角形の辺の長さが UV 上と立体で (伸縮・しわの範囲で) 一致する
      const ratio: number[] = [];
      const count = doc.accessors[camo.indices].count;
      for (let t = 0; t < count; t += 3 * 7) {
        const [p, q] = [read(camo.indices, t, 0), read(camo.indices, t + 1, 0)];
        const d = (attr: string, n: number, s: number) =>
          Math.hypot(
            ...Array.from(
              { length: n },
              (_, k) => (read(camo.attributes[attr], p, k) - read(camo.attributes[attr], q, k)) * s,
            ),
          );
        const l3 = d("POSITION", 3, scale / 32767);
        if (l3 > 0.003) ratio.push(d("TEXCOORD_0", 2, 1) / l3);
      }
      ratio.sort((a, b) => a - b);
      expect(ratio[ratio.length >> 1]).toBeGreaterThan(0.95);
      expect(ratio[ratio.length >> 1]).toBeLessThan(1.06);
    });
  }
});
