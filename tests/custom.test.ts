// オリジナル迷彩 (genCustom): どのつまみの組み合わせでも色が消えず、面積比とタイルの連続が保たれること。
import { describe, expect, it } from "vitest";
import {
  CUSTOM_FORMS,
  CUSTOM_SHAPE,
  type CustomShape,
  type GenResult,
  generate,
  normalizeShape,
} from "../src/core/camo.js";

const gen = (
  shape: Partial<CustomShape>,
  w = 256,
  h = 256,
  seed = 1234,
  scale = 1,
  tileable = true,
) => generate("custom", w, h, seed, scale, { tileable, shape: { ...CUSTOM_SHAPE, ...shape } });
const shares = (r: GenResult, n: number) => {
  const c = new Array(n).fill(0);
  for (const v of r.index) c[v]++;
  return c.map((v) => v / r.index.length);
};

describe("genCustom", () => {
  it("形を渡さなければ既定の形と同じ", () => {
    expect(generate("custom", 128, 128, 7, 1).index).toEqual(gen({}, 128, 128, 7).index);
  });

  it.each(CUSTOM_FORMS)("%s: 同じ形・シードで同じ出力、つまみを動かすと変わる", (form) => {
    const base = gen({ form }).index;
    expect(gen({ form }).index).toEqual(base);
    for (const patch of [
      { size: 100 },
      { stretch: -60 },
      { edge: 100 },
      { detail: 100 },
      { ground: 90 },
      { colors: 5 },
    ]) {
      const next = gen({ form, ...patch }).index;
      let d = 0;
      for (let i = 0; i < base.length; i++) if (base[i] !== next[i]) d++;
      expect(d / base.length, JSON.stringify(patch)).toBeGreaterThan(0.05);
    }
  });

  // 横長・縦長 × 低スケールはキャンバスに塊が数個しか入らず、他の手法で色が消えたことのある条件
  it.each(CUSTOM_FORMS)("%s: 縦横比・スケール・極端なつまみで色が消えない", (form) => {
    for (const [w, h] of [
      [256, 256],
      [256, 128],
      [128, 256],
    ])
      for (const scale of [0.4, 0.7, 2])
        for (const colors of [2, 6])
          for (const knob of [
            {},
            { size: 100, stretch: 100, ground: 100, detail: 0 },
            { size: 100, stretch: -100, ground: 0, detail: 100 },
          ])
            for (const seed of [777, 211025]) {
              const at = JSON.stringify({ w, h, scale, colors, ...knob, seed });
              const s = shares(gen({ form, colors, ...knob }, w, h, seed, scale), colors);
              expect(Math.min(...s), at).toBeGreaterThan(0.004);
            }
  });

  it.each(CUSTOM_FORMS)("%s: 面積比がスケールと出力サイズで変わらない", (form) => {
    const ref = shares(gen({ form }, 512, 512), 4);
    // 破片は 1 個単位でしか割り当てられないので、角張った形だけ許容を広げる
    const tol = form === "angular" ? 0.05 : 0.015;
    for (const [w, h, scale] of [
      [512, 256, 0.4],
      [256, 512, 0.4],
      [256, 256, 0.7],
      [1024, 1024, 1],
      [256, 256, 2],
    ])
      shares(gen({ form }, w, h, 777, scale), 4).forEach((v, c) => {
        expect(Math.abs(v - ref[c]), `${w}x${h} ×${scale} 色${c}`).toBeLessThan(tol);
      });
  });

  it("角張った: 破片が 65536 以上でも面積比が崩れない (度数分布で閾値を求める経路)", () => {
    // 破片は scale² で増える。個数で数えると 1 色で塗り潰される
    const s = shares(gen({ form: "angular", edge: 100 }, 1024, 1024, 1234, 10), 4);
    const ref = shares(gen({ form: "angular", edge: 100 }, 1024, 1024, 1234, 2), 4);
    s.forEach((v, c) => {
      expect(Math.abs(v - ref[c]), `色${c}`).toBeLessThan(0.01);
    });
  });

  it("丸い: 場の格子が粗くなる細長い高スケールでも面積比が崩れない", () => {
    const shape = { ...CUSTOM_SHAPE, colors: 3, detail: 94, ground: 29 };
    const s = shares(gen(shape, 512, 6144, 1234, 10), 3);
    const ref = shares(gen(shape, 512, 512, 1234, 1), 3);
    s.forEach((v, c) => {
      expect(Math.abs(v - ref[c]), `色${c}`).toBeLessThan(0.02);
    });
  });

  it("デジタル: 1 セルが 1px 未満でも、プレビューと書き出しのセルが一致する", () => {
    const out = gen({ form: "digital" }, 1024, 2048, 1234, 10);
    const preview = gen({ form: "digital" }, 384, 768, 1234, 10);
    expect(preview.grid?.gw).toBe(out.grid?.gw);
    expect(preview.grid?.cellColor).toEqual(out.grid?.cellColor);
    expect(preview.index).toHaveLength(384 * 768);
    shares(preview, 4).forEach((v, c) => {
      expect(Math.abs(v - shares(out, 4)[c]), `色${c}`).toBeLessThan(0.01);
    });
  });

  it.each(CUSTOM_FORMS)("%s: 出力サイズを変えても同じ配置になる", (form) => {
    const a = gen({ form }, 256, 256);
    const b = gen({ form }, 1024, 1024);
    // セル幅が整数 px にならないので、デジタルは画素ではなくセルで比べる
    if (a.grid) return expect(b.grid?.cellColor).toEqual(a.grid.cellColor);
    let same = 0;
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++)
        if (a.index[y * 256 + x] === b.index[(y * 4 + 2) * 1024 + x * 4 + 2]) same++;
    expect(same / 65536).toBeGreaterThan(0.95);
  });

  it.each(CUSTOM_FORMS)("%s: タイルの継ぎ目が内部と同じ程度に連続する", (form) => {
    // 右端→左端、下端→上端の変化数を、内部の隣接行・列の平均と比べる。伸びの両端でも確かめる
    for (const stretch of [-100, 0, 100])
      for (const [w, h] of [
        [256, 256],
        [256, 128],
      ]) {
        const ratio = (tileable: boolean) => {
          let seam = 0;
          let inner = 0;
          for (const seed of [1234, 777, 211025]) {
            const r = gen({ form, stretch }, w, h, seed, 1, tileable);
            const g = r.grid ?? { gw: w, gh: h, cellColor: r.index };
            const at = (x: number, y: number) => g.cellColor[(y % g.gh) * g.gw + (x % g.gw)];
            for (let y = 0; y < g.gh; y++)
              for (let x = 0; x < g.gw; x++) {
                if (at(x, y) !== at(x + 1, y)) x === g.gw - 1 ? seam++ : (inner += 1 / (g.gw - 1));
                if (at(x, y) !== at(x, y + 1)) y === g.gh - 1 ? seam++ : (inner += 1 / (g.gh - 1));
              }
          }
          return seam / inner;
        };
        expect(ratio(true), `${w}x${h} 伸び ${stretch}`).toBeLessThan(1.8);
        // 指標の妥当性: シームレス OFF では明確に不連続になる
        expect(ratio(false)).toBeGreaterThan(1.5 * ratio(true));
      }
  });

  it("デジタルだけがセルグリッドを返し、index と一致する", () => {
    expect(gen({ form: "organic" }).grid).toBeUndefined();
    expect(gen({ form: "angular" }).grid).toBeUndefined();
    const r = gen({ form: "digital" }, 300, 200);
    const g = r.grid;
    if (!g) throw new Error("grid がない");
    for (let y = 0; y < 200; y += 7)
      for (let x = 0; x < 300; x += 7)
        expect(r.index[y * 300 + x]).toBe(
          g.cellColor[
            Math.floor(((y + 0.5) * g.gh) / 200) * g.gw + Math.floor(((x + 0.5) * g.gw) / 300)
          ],
        );
  });

  it("normalizeShape は型の違う値・範囲外を丸める", () => {
    expect(normalizeShape()).toEqual(CUSTOM_SHAPE);
    expect(
      normalizeShape({ form: 3, colors: "5", size: Number.NaN, stretch: 1e9, edge: -1 }),
    ).toEqual({
      ...CUSTOM_SHAPE,
      stretch: 100,
      edge: 0,
    });
  });
});
