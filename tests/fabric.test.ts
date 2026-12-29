// 布の質感: 全オフで恒等 / 決定的 / 帯の切り方に依らない / 端がつながる / 画素数が違っても同じ布 / URL の往復
import { describe, expect, it } from "vitest";
import { CLOTHS, clothMapMm, clothNormalMap, clothVisibility } from "../src/lib/cloth";
import {
  FABRIC_OFF,
  type FabricSettings,
  fabricPainter,
  gridVisibility,
  paintedLayer,
  parseFabric,
  serializeFabric,
  weaveVisibility,
} from "../src/lib/fabric";
import { DEFAULT_STATE, parseState, serializeState } from "../src/lib/state";
import { WEARS } from "../src/lib/wear";
import { WRINKLES } from "../src/lib/wrinkle";

const GREY = [120, 110, 90];
const flat = (w: number, h: number) => {
  const a = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < a.length; i += 4) a.set([...GREY, 255], i);
  return a;
};
const only = (p: Partial<FabricSettings>) => ({ ...FABRIC_OFF, ...p });
const paint = (
  w: number,
  h: number,
  settings: FabricSettings,
  tile = { w: 300, h: 300 },
  seed = 7,
) => {
  const a = flat(w, h);
  fabricPainter(w, h, { settings, tile, seed })(a);
  return a;
};

const EFFECTS: [string, FabricSettings][] = [
  ["リップストップ", only({ ripstop: 100, grid: 7 })],
  ["織り目", only({ weave: 100 })],
  ["褪色", only({ fade: 100 })],
  ["汚し", only({ soil: 100 })],
  ["全部", { ...FABRIC_OFF, ripstop: 60, grid: 9, weave: 60, fade: 60, soil: 60 }],
  ...CLOTHS.map((kind, i): [string, FabricSettings] => [`生地 ${kind}`, only({ cloth: i + 1 })]),
  ...WEARS.map((kind, i): [string, FabricSettings] => [`使い込み ${kind}`, only({ wear: i + 1 })]),
  ...WRINKLES.map((kind, i): [string, FabricSettings] => [
    `しわ ${kind}`,
    only({ wrinkle: i + 1 }),
  ]),
];

describe("布の質感", () => {
  it("全オフなら 1 画素も変えない", () => {
    expect(paint(256, 200, FABRIC_OFF)).toEqual(flat(256, 200));
  });

  it.each(EFFECTS)("%s: 決定的で、帯に分けても同じ。不透明のまま", (_, s) => {
    const [w, h] = [301, 256];
    const tile = { w: 120, h: 102 };
    const whole = paint(w, h, s, tile);
    expect(whole).not.toEqual(flat(w, h));
    expect(paint(w, h, s, tile)).toEqual(whole);
    const banded = flat(w, h);
    const p = fabricPainter(w, h, { settings: s, tile, seed: 7 });
    for (let y = 0; y < h; y += 37) p(banded.subarray(y * w * 4, Math.min(h, y + 37) * w * 4), y);
    expect(banded).toEqual(whole);
    for (let i = 3; i < whole.length; i += 4) if (whole[i] !== 255) throw new Error("alpha");
  });

  it("むらと汚れはシードで変わる", () => {
    const s = only({ fade: 100, soil: 100 });
    expect(paint(128, 128, s, undefined, 1)).not.toEqual(paint(128, 128, s, undefined, 2));
  });

  // 端をまたぐ隣どうしの差が、内側の隣どうしの差の範囲に収まれば継ぎ目は見えない。
  // 間隔で割り切れない寸法を使う
  it.each(EFFECTS)("%s: 上下左右の端がつながる", (_, s) => {
    const [w, h] = [512, 400];
    const a = paint(w, h, s, { w: 233, h: 182 });
    const col = (x0: number, x1: number) => {
      let d = 0;
      for (let y = 0; y < h; y++) d += Math.abs(a[(y * w + x0) * 4] - a[(y * w + x1) * 4]);
      return d / h;
    };
    const row = (y0: number, y1: number) => {
      let d = 0;
      for (let x = 0; x < w; x++) d += Math.abs(a[(y0 * w + x) * 4] - a[(y1 * w + x) * 4]);
      return d / w;
    };
    const maxCol = Math.max(...Array.from({ length: w - 1 }, (_, x) => col(x, x + 1)));
    const maxRow = Math.max(...Array.from({ length: h - 1 }, (_, y) => row(y, y + 1)));
    expect(col(w - 1, 0)).toBeLessThanOrEqual(maxCol);
    expect(row(h - 1, 0)).toBeLessThanOrEqual(maxRow);
  });

  // プレビュー (小) と書き出し (大) は同じ布を違う画素数で写したもの。大を縮小すれば小になる
  it.each(EFFECTS)("%s: 画素数が違っても同じ布になる", (_, s) => {
    const n = 768;
    const small = paint(n, n, s);
    const big = paint(n * 3, n * 3, s);
    let sd = 0;
    let ss = 0;
    let dd = 0;
    let mean = 0;
    const down = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let v = 0;
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 3; i++) v += big[((y * 3 + j) * n * 3 + x * 3 + i) * 4] / 9;
        }
        down[y * n + x] = v;
        mean += v / (n * n);
      }
    }
    let meanS = 0;
    for (let i = 0; i < n * n; i++) meanS += small[i * 4] / (n * n);
    for (let i = 0; i < n * n; i++) {
      const p = small[i * 4] - meanS;
      const q = down[i] - mean;
      sd += p * q;
      ss += p * p;
      dd += q * q;
    }
    expect(Math.abs(meanS - mean)).toBeLessThan(1.5);
    expect(sd / Math.sqrt(ss * dd)).toBeGreaterThan(0.9);
  });

  it("画素が足りない寸法では織り目と格子を描かない (モアレを出さない)", () => {
    const tile = { w: 1500, h: 1500 };
    expect(weaveVisibility({ w: 768, h: 768 }, tile)).toBe(0);
    expect(paint(768, 768, only({ weave: 100, ripstop: 100, grid: 3 }), tile)).toEqual(
      flat(768, 768),
    );
    expect(weaveVisibility({ w: 1024, h: 1024 }, { w: 300, h: 300 })).toBe(1);
  });

  it("格子の見え方の目安が、実際に描かれる濃淡と揃う", () => {
    const at = (px: number, mm: number, grid: number) =>
      gridVisibility({ w: px, h: px }, { w: mm, h: mm }, grid);
    expect(at(768, 1100, 3)).toBe(0); // 生地 1100mm のプレビュー
    expect(at(6496, 1100, 3)).toBeGreaterThan(0.8); // 同 150dpi の書き出し
    const contrast = (px: number, mm: number, grid: number) => {
      const a = paint(px, px, only({ ripstop: 100, grid }), { w: mm, h: mm });
      let sum = 0;
      let sq = 0;
      for (let x = 0; x < px; x++) {
        const v = a[(px * 40 + x) * 4];
        sum += v / px;
        sq += (v * v) / px;
      }
      return Math.sqrt(sq - sum * sum);
    };
    const full = contrast(1600, 100, 6);
    for (const [px, mm] of [
      [768, 300],
      [768, 420],
    ]) {
      expect(contrast(px, mm, 6) / full).toBeCloseTo(at(px, mm, 6), 0.5);
    }
  });

  it("真っ黒と真っ白でも格子と織り目が見え、黒は白くならない", () => {
    const s = only({ ripstop: 100, weave: 100 });
    const range = (v: number) => {
      const a = flat(768, 768).fill(v);
      fabricPainter(768, 768, { settings: s, tile: { w: 300, h: 300 }, seed: 7 })(a);
      let [lo, hi] = [255, 0];
      for (let i = 0; i < a.length; i += 4) {
        lo = Math.min(lo, a[i]);
        hi = Math.max(hi, a[i]);
      }
      return hi - lo;
    };
    expect(range(0)).toBeGreaterThan(8);
    expect(range(0)).toBeLessThan(50);
    expect(range(255)).toBeGreaterThan(20);
  });
});

describe("生地", () => {
  it("画素が足りない寸法では描かない (モアレを出さない)", () => {
    const tile = { w: 3000, h: 3000 };
    for (const [i, kind] of CLOTHS.entries()) {
      if (kind === "quilt") continue; // 縫い目の間隔が広いので、この寸法でも写る
      expect(clothVisibility(kind, { w: 768, h: 768 }, tile, 6), kind).toBe(0);
      expect(paint(768, 768, only({ cloth: i + 1 }), tile), kind).toEqual(flat(768, 768));
      expect(clothVisibility(kind, { w: 1024, h: 1024 }, { w: 300, h: 300 }, 6), kind).toBe(1);
    }
  });

  it("写らなくなる寸法の手前で、糸のむらだけが残らない", () => {
    // 帆布の糸の周期 2.2mm が 2.5px を少し上回る寸法
    const a = paint(400, 400, only({ cloth: 4, relief: 100 }), { w: 348, h: 348 });
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs(a[i] - GREY[0]) > 3) throw new Error(`${i}: ${a[i]}`);
    }
  });

  it("凹凸 0% なら生地を選んでいても 1 画素も変えない", () => {
    expect(paint(256, 200, only({ cloth: 1, relief: 0 }))).toEqual(flat(256, 200));
  });

  it.each(CLOTHS)("%s: 法線マップの長さが 1 で、上下左右の端がつながる", (kind) => {
    const n = 512;
    const a = clothNormalMap(kind, 7, n);
    const at = (x: number, y: number, c: number) => a[(y * n + x) * 4 + c] / 127.5 - 1;
    for (let i = 0; i < n * n; i += 97) {
      const [x, y] = [i % n, Math.floor(i / n)];
      expect(Math.hypot(at(x, y, 0), at(x, y, 1), at(x, y, 2))).toBeCloseTo(1, 1);
    }
    const step = (p: number, q: number, column: boolean) => {
      let d = 0;
      for (let i = 0; i < n; i++) {
        for (const c of [0, 1]) {
          d += Math.abs(column ? at(p, i, c) - at(q, i, c) : at(i, p, c) - at(i, q, c));
        }
      }
      return d;
    };
    for (const column of [true, false]) {
      const inner = Array.from({ length: n - 1 }, (_, i) => step(i, i + 1, column));
      expect(step(n - 1, 0, column)).toBeLessThanOrEqual(Math.max(...inner) * 1.05);
    }
  });

  it("使い込み・しわが 0% なら種類を選んでいても 1 画素も変えない", () => {
    expect(paint(256, 200, only({ wear: 3, worn: 0 }))).toEqual(flat(256, 200));
    expect(paint(256, 200, only({ wrinkle: 2, depth: 0 }))).toEqual(flat(256, 200));
  });

  it("畳みじわの折り目と折り目の中間に、段差の線が出ない", () => {
    const [w, h] = [1000, 400];
    const a = paint(w, h, only({ wrinkle: 1, depth: 100 }), { w: 200, h: 80 });
    const mean = Array.from({ length: w }, (_, x) => {
      let sum = 0;
      for (let y = 0; y < h; y++) sum += a[(y * w + x) * 4];
      return sum / h;
    });
    // 折り目は 100mm ごとで 0.18 ずれるので、中間は 32mm と 132mm
    for (const mid of [160, 660]) {
      for (let x = mid - 4; x < mid + 4; x++) {
        expect(Math.abs(mean[x + 1] - mean[x]), `x=${x}`).toBeLessThan(2);
      }
    }
  });

  it("リップストップの法線マップには格子が整数本入る", () => {
    for (const grid of [3, 7, 20]) expect(clothMapMm("ripstop", grid).w % grid).toBe(0);
  });
});

describe("布の質感の URL", () => {
  it("生地は番号で書き、効かない項目は省く", () => {
    const s = { ...DEFAULT_STATE, fabric: only({ cloth: 1, relief: 80, grid: 8, fade: 20 }) };
    expect(serializeState(s)).toBe(`?s=${s.seed}&fx=c1d80g8f20`);
    expect(parseState(serializeState(s))).toEqual(s);
    expect(serializeFabric(only({ cloth: 4, grid: 9 }))).toBe("c4");
    expect(serializeFabric(only({ relief: 80, worn: 20, fade: 5 }))).toBe("f5");
    expect(serializeFabric(only({ wear: 3, worn: 100 }))).toBe("u3v100");
    expect(parseFabric("u3v100")).toEqual(only({ wear: 3, worn: 100 }));
    expect(serializeFabric(only({ wrinkle: 2, depth: 80 }))).toBe("n2m80");
    expect(parseFabric("n2m80")).toEqual(only({ wrinkle: 2, depth: 80 }));
    expect(parseFabric("u99n9")).toEqual(FABRIC_OFF);
    // まだ無い番号は「なし」にする (別の生地に化けさせない)
    for (const v of ["c99", "c-1", "c1.5"]) expect(parseFabric(v).cloth, v).toBe(0);
  });
  it("往復で一致し、既定値は省略する", () => {
    const s = {
      ...DEFAULT_STATE,
      fabric: { ...FABRIC_OFF, ripstop: 40, grid: 8, weave: 30, fade: 20, soil: 10 },
    };
    expect(serializeState(s)).toBe(`?s=${s.seed}&fx=r40g8w30f20s10`);
    expect(parseState(serializeState(s))).toEqual(s);
    expect(serializeFabric(only({ ripstop: 40 }))).toBe("r40");
    expect(serializeFabric(only({ grid: 9, fade: 5 }))).toBe("f5");
    expect(serializeState(DEFAULT_STATE)).not.toContain("fx");
  });
  it("範囲外は丸め、読めない項目は既定に戻す", () => {
    expect(parseFabric("r999g99w-5f12.6")).toEqual(only({ ripstop: 100, grid: 20, fade: 13 }));
    expect(parseFabric("r50g0")).toEqual(only({ ripstop: 50, grid: 3 }));
    for (const v of [null, "", "abc", "50", "x30", "r", "NaN", "rInfinity"]) {
      expect(parseFabric(v), String(v)).toEqual(FABRIC_OFF);
    }
  });
});

describe("paintedLayer", () => {
  it("塗装には格子と織り目を重ねず、拡大した柄の寸法で褪色と汚れを計算する", () => {
    const settings = only({ cloth: 2, wrinkle: 1, ripstop: 50, weave: 40, fade: 30, soil: 20 });
    expect(paintedLayer({ settings, seed: 3, tile: { w: 300, h: 200 } }, 8)).toEqual({
      settings: { ...settings, cloth: 0, wrinkle: 0, ripstop: 0, weave: 0 },
      seed: 3,
      tile: { w: 2400, h: 1600 },
    });
  });
});
