import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  crumpleNormalMap,
  fitDistance,
  MODELS_3D,
  shouldRefine,
  textureRepeat,
  tileSizeMm,
  toMm,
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

describe("fitDistance", () => {
  it("縦長の画面では水平画角に合わせて離れる", () => {
    expect(fitDistance(100, 28, 0.5)).toBeGreaterThan(fitDistance(100, 28, 1));
  });
  it("横長では垂直画角が効き、それ以上は変わらない", () => {
    expect(fitDistance(100, 28, 2)).toBeCloseTo(fitDistance(100, 28, 1));
    expect(fitDistance(100, 60, 1)).toBeCloseTo(200);
  });
});

describe("shouldRefine", () => {
  it("重い柄は高解像度化しない", () => {
    expect(shouldRefine(1200, 768)).toBe(true);
    expect(shouldRefine(5000, 768)).toBe(false);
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

// tools/3d の生成物が実行時の前提 (マテリアル名・実寸 UV・AO) を満たしているか
describe("public/3d/*.glb", () => {
  const COMP = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 } as const;
  for (const model of MODELS_3D.filter((m) => m !== "sphere")) {
    it(model, () => {
      const buf = readFileSync(new URL(`../public/3d/${model}.glb`, import.meta.url));
      expect(buf.toString("latin1", 0, 4)).toBe("glTF");
      expect(buf.readUInt32LE(8)).toBe(buf.length);
      const jl = buf.readUInt32LE(12);
      const doc = JSON.parse(buf.toString("utf8", 20, 20 + jl));
      const bin = buf.subarray(28 + jl);
      const names = doc.materials.map((m: { name: string }) => m.name);
      expect(names).toContain("camo");
      for (const n of names)
        expect(["camo", "webbing", "lining", "thread", "plastic", "metal"]).toContain(n);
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
      const camo = doc.meshes[0].primitives[names.indexOf("camo")];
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
