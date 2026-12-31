// 塊の上に散る小石 (genLayered の P.chips) と、その群れ (C.clump)。スナップショットが見ない性質を固定する
import { describe, expect, it } from "vitest";
import { generate } from "../../src/core/camo.js";
import { testSamePictureMore } from "../helpers/same-picture";

const KEY = "borderguard_sa";
const N = 512;
const WHITE = 3;

describe("borderguard_sa の小石", () => {
  it.each([1234, 777, 211025])("seed %i: 消えずに残り、一様ではなく群れて散る", (seed) => {
    const a = generate(KEY, N, N, seed, 1).index;
    const G = 8;
    const cells = new Array(G * G).fill(0);
    a.forEach((v, i) => {
      if (v !== WHITE) return;
      const x = i % N;
      cells[Math.floor(((i - x) / N / N) * G) * G + Math.floor((x / N) * G)]++;
    });
    const total = cells.reduce((s, v) => s + v, 0);
    expect(total / a.length).toBeGreaterThan(0.003);
    // 白の多い 1/4 の区画に、一様なら 1/4 のところ半分以上が集まる
    const top = cells.sort((p, q) => q - p).slice(0, (G * G) / 4);
    expect(top.reduce((s, v) => s + v, 0) / total).toBeGreaterThan(0.5);
  });
});

testSamePictureMore(KEY);
