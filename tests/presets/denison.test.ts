// 太い筆跡と重なりの色。スナップショットが見ない性質 (面積比と、色の欠け) を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "denison";
const TARGET = [0.3, 0.3, 0.2, 0.2];
const share = (a: Uint8Array, c: number) => a.reduce((n, v) => n + +(v === c), 0) / a.length;

describe("denison の面積比", () => {
  it("目標に追従する (12 シード)", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = generate(KEY, 512, 512, seed, 1).index;
      TARGET.forEach((v, c) => {
        expect(Math.abs(share(a, c) - v), `seed ${seed} / color ${c}`).toBeLessThan(0.12);
      });
    }
  }, 60_000);

  it.each([0.5, 1, 2, 5])(
    "×%f でも色が欠けない (12 シード)",
    (scale) => {
      for (let seed = 1; seed <= 12; seed++) {
        const a = generate(KEY, 384, 384, seed, scale).index;
        TARGET.forEach((_, c) => {
          expect(share(a, c), `seed ${seed} / color ${c}`).toBeGreaterThan(0);
        });
      }
    },
    60_000,
  );
});

describe("denison の赤茶の一筆", () => {
  const W = 512;
  const brown = (seed: number) => {
    const a = generate(KEY, W, W, seed, 1).index;
    return Uint8Array.from(a, (v) => +(v === 2 || v === 3));
  };

  it("短い塊に分かれず、長く続く (12 シードの平均)", () => {
    let sum = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const b = brown(seed);
      const total = b.reduce((n, v) => n + v, 0);
      let largest = 0;
      for (let i = 0; i < b.length; i++) {
        if (!b[i]) continue;
        const stack = [i];
        b[i] = 0;
        let size = 0;
        while (stack.length) {
          const k = stack.pop() as number;
          size++;
          const x = k % W;
          const y = (k - x) / W;
          for (const q of [
            y * W + ((x + 1) % W),
            y * W + ((x + W - 1) % W),
            ((y + 1) % W) * W + x,
            ((y + W - 1) % W) * W + x,
          ])
            if (b[q]) {
              b[q] = 0;
              stack.push(q);
            }
        }
        largest = Math.max(largest, size);
      }
      sum += largest / total;
    }
    expect(sum / 12).toBeGreaterThan(0.6);
  }, 60_000);

  // 右下がりだけに並ぶと、一方向に払った別の図案に見える
  it("右下がりと左下がりのどちらかに偏らない (24 シードの合計)", () => {
    let right = 0;
    let left = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const b = brown(seed);
      const D = 6;
      for (let y = D; y < W - D; y += 2)
        for (let x = D; x < W - D; x += 2) {
          const gx = b[y * W + x + D] - b[y * W + x - D];
          const gy = b[(y + D) * W + x] - b[(y - D) * W + x];
          if (gx * gy < 0) right++;
          if (gx * gy > 0) left++;
        }
    }
    expect(right / (right + left)).toBeGreaterThan(0.35);
    expect(right / (right + left)).toBeLessThan(0.65);
  }, 60_000);
});

testSamePictureMore(KEY);
