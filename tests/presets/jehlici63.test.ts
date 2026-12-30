// 雨線の下の水染み (P.under) と、先細りの線 (P.taper)。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "jehlici63";
const N = 512;

describe("jehlici63", () => {
  it.each([1234, 777, 211025])("seed %i: 線は縦長で、水染みは線より大きな面になる", (seed) => {
    const a = generate(KEY, N, N, seed, 1).index;
    // 色ごとの、横方向と縦方向に同じ色が続く長さの平均
    const run = (c: number, dx: number, dy: number) => {
      let px = 0;
      let runs = 0;
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          if (a[y * N + x] !== c) continue;
          px++;
          if (a[((y + dy) % N) * N + ((x + dx) % N)] !== c) runs++;
        }
      }
      return px / runs;
    };
    expect(run(2, 0, 1)).toBeGreaterThan(run(2, 1, 0) * 3);
    expect(run(1, 1, 0)).toBeGreaterThan(run(2, 1, 0) * 2);
  });
});

testSamePictureMore(KEY);
