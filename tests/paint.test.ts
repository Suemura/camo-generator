// 塗り分け図案 (genPaint) の構造不変条件。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../src/core/camo.js";
import { testSamePictureMore } from "./helpers/same-picture";

const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("ローゼンジ", () => {
  const SEAM = 5;

  it("5 色がほぼ同じ面積で、境目の線は細い (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate("lozenge5", 384, 384, seed, 1).index;
      for (let c = 0; c < SEAM; c++) {
        expect(Math.abs(share(a, c) - 0.19), `seed ${seed} / color ${c}`).toBeLessThan(0.05);
      }
      expect(share(a, SEAM), `seed ${seed}`).toBeLessThan(0.08);
    }
  });

  it("線を挟んで上下に並ぶ面は色が違う (12 シード)", () => {
    const n = 512;
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate("lozenge5", n, n, seed, 1).index;
      let same = 0;
      let all = 0;
      for (let y = 4; y < n - 4; y++) {
        for (let x = 0; x < n; x++) {
          const up = a[(y - 3) * n + x];
          const down = a[(y + 3) * n + x];
          if (a[y * n + x] !== SEAM || up === SEAM || down === SEAM) continue;
          all++;
          if (up === down) same++;
        }
      }
      // 頂点のそばでは、1 つの面が線の上下に回り込む
      expect(same / all, `seed ${seed}`).toBeLessThan(0.02);
    }
  });

  it("布に刷った柄なので、同じ並びが一定の幅で繰り返す", () => {
    const n = 384;
    const a = generate("lozenge5", n, n, 1234, 2).index;
    let diff = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n / 2; x++) if (a[y * n + x] !== a[y * n + x + n / 2]) diff++;
    }
    expect(diff).toBe(0);
  });
});

describe("極端な寸法とスケールのローゼンジ", () => {
  it.each([
    [1024, 64, 1],
    [1024, 64, 0.4],
    [768, 768, 10],
  ])("%d×%d ×%f でも境目の線が面を埋めない", (w, h, scale) => {
    expect(share(generate("lozenge5", w, h, 1234, scale).index, 5)).toBeLessThan(0.2);
  });

  it("基準寸法より小さく描いても、線が太らない (粗いプレビュー)", () => {
    const ref = { w: 768, h: 768 };
    const full = share(generate("lozenge5", 768, 768, 1234, 1).index, 5);
    const coarse = share(generate("lozenge5", 192, 192, 1234, 1, { ref }).index, 5);
    expect(Math.abs(coarse - full)).toBeLessThan(0.01);
  });
});

describe("ダズル", () => {
  it.each([0.7, 1, 2])("×%f: 白と暗い色がどちらも大きく残る (12 シード)", (scale) => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate("dazzle", 256, 256, seed, scale).index;
      expect(share(a, 0), `seed ${seed}`).toBeGreaterThan(0.2);
      expect(share(a, 1) + share(a, 2) + share(a, 3), `seed ${seed}`).toBeGreaterThan(0.2);
    }
  });
});

for (const key of ["lozenge5", "dazzle"] as const) testSamePictureMore(key);
