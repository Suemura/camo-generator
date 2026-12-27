import { describe, expect, it } from "vitest";
import { SURFACE_TILE_MM, type SurfaceKind, surfaceMap } from "@/lib/preview3d-surface";

describe.each(Object.keys(SURFACE_TILE_MM) as SurfaceKind[])("無地素材の表面: %s", (kind) => {
  const size = 256;
  const px = surfaceMap(kind, size);
  const diff = (a: number, b: number) =>
    Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2]);

  it("決定的で、上下左右がつながる", () => {
    expect(surfaceMap(kind, size)).toEqual(px);
    let seam = 0;
    let inner = 0;
    for (let i = 0; i < size; i++) {
      seam +=
        diff(i * size * 4, (i * size + size - 1) * 4) + diff(i * 4, ((size - 1) * size + i) * 4);
      const m = size / 2;
      inner +=
        diff((i * size + m) * 4, (i * size + m - 1) * 4) +
        diff((m * size + i) * 4, ((m - 1) * size + i) * 4);
    }
    // 模様の山と谷の位置で差は変わるので、桁が違わないことだけを見る
    expect(seam).toBeLessThan(inner * 3 + size * 12);
  });

  it("濃淡の平均は等倍 (128) の近くで、部品の色を大きく変えない", () => {
    let sum = 0;
    for (let i = 2; i < px.length; i += 4) sum += px[i];
    const mean = sum / (size * size);
    expect(mean).toBeGreaterThan(95);
    expect(mean).toBeLessThan(150);
  });
});
