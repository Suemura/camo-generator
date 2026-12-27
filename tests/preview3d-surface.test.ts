import { describe, expect, it } from "vitest";
import {
  SURFACE_TILE_MM,
  type SurfaceKind,
  surfaceMap,
  surfaceSampler,
} from "@/lib/preview3d-surface";

describe.each(Object.keys(SURFACE_TILE_MM) as SurfaceKind[])("無地素材の表面: %s", (kind) => {
  const size = 256;
  const px = surfaceMap(kind, size);
  const at = surfaceSampler(kind);

  it("決定的", () => {
    expect(surfaceMap(kind, size)).toEqual(px);
  });

  it("上下左右がつながる (1 枚ぶんずらしても同じ値)", () => {
    let worst = 0;
    for (let i = 0; i < 64; i++) {
      for (let j = 0; j < 64; j++) {
        const u = (i + 0.3) / 64;
        const v = (j + 0.7) / 64;
        const a = at(u, v);
        for (const b of [at(u + 1, v), at(u, v + 1)]) {
          worst = Math.max(worst, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
        }
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it("法線の縦の向きは、テクスチャの v (画像の上向き) に高さが増える所で G < 128", () => {
    const h = (x: number, y: number) => at((x + 0.5) / size, (y + 0.5) / size)[0];
    let sum = 0;
    for (let y = 1; y < size - 1; y++) {
      for (let x = 0; x < size; x++) {
        sum += (px[(y * size + x) * 4 + 1] - 127.5) * (h(x, y - 1) - h(x, y + 1));
      }
    }
    expect(sum).toBeLessThan(0);
  });

  it("濃淡の平均は等倍 (128) の近くで、部品の色を大きく変えない", () => {
    let sum = 0;
    for (let i = 2; i < px.length; i += 4) sum += px[i];
    const mean = sum / (size * size);
    expect(mean).toBeGreaterThan(95);
    expect(mean).toBeLessThan(150);
  });
});
