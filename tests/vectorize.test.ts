// 輪郭の SVG (contourToSvg) の性質を、手で作った小さいマップと実プリセットで固定する。
// 判定は path を読み直して画素中心で塗り直す独立した実装で行う
import { describe, expect, it } from "vitest";
import {
  type GenResult,
  generate,
  PRESETS,
  type PresetKey,
  registerSources,
} from "../src/core/camo.js";
import * as digsrc from "../src/core/digsrc.js";
import { gridToSvg, svgSupported, toSvg } from "../src/lib/export";
import { type ContourOptions, contourToSvg } from "../src/lib/vectorize";

registerSources(digsrc);

const PALETTE = ["#000000", "#111111", "#222222", "#333333", "#444444"];

/** 1 文字 = 1 画素の色番号 */
function map(...rows: string[]): GenResult {
  return { w: rows[0].length, h: rows.length, index: Uint8Array.from(rows.join(""), Number) };
}

type Point = [number, number];
interface Shape {
  color: number;
  contours: Point[][];
}

function readPath(d: string): Point[][] {
  const out: Point[][] = [];
  let x = 0;
  let y = 0;
  for (const m of d.matchAll(/([Ml])([^Mlz]*)/g)) {
    const v = (m[2].match(/-?(?:\d*\.\d+|\d+)/g) ?? []).map(Number);
    if (m[1] === "M") {
      expect(v).toHaveLength(2);
      [x, y] = v;
      out.push([[x, y]]);
      continue;
    }
    expect(v.length % 2).toBe(0);
    for (let i = 0; i < v.length; i += 2) {
      x = Math.round((x + v[i]) * 10) / 10;
      y = Math.round((y + v[i + 1]) * 10) / 10;
      out[out.length - 1].push([x, y]);
    }
  }
  return out;
}

function read(svg: string) {
  const color = (hex: string) => PALETTE.indexOf(hex);
  const base = color((svg.match(/<rect[^>]*fill="([^"]+)"/) as RegExpMatchArray)[1]);
  const shapes: Shape[] = [...svg.matchAll(/<path fill="([^"]+)" d="([^"]*)"/g)].map((m) => ({
    color: color(m[1]),
    contours: readPath(m[2]),
  }));
  return { base, shapes };
}

/** 既定の nonzero 規則で画素中心を塗る */
function rasterize(svg: string, w: number, h: number): Uint8Array {
  const { base, shapes } = read(svg);
  const out = new Uint8Array(w * h).fill(base);
  for (const { color, contours } of shapes) {
    const rows: [number, number][][] = Array.from({ length: h }, () => []);
    for (const c of contours) {
      c.forEach(([x0, y0], i) => {
        const [x1, y1] = c[(i + 1) % c.length];
        const hi = Math.max(y0, y1);
        for (let r = Math.max(0, Math.ceil(Math.min(y0, y1) - 0.5)); r < h && r + 0.5 < hi; r++) {
          rows[r].push([x0 + ((r + 0.5 - y0) * (x1 - x0)) / (y1 - y0), Math.sign(y1 - y0)]);
        }
      });
    }
    rows.forEach((cross, r) => {
      cross.sort((a, b) => a[0] - b[0]);
      let winding = 0;
      for (let i = 0; i + 1 < cross.length; i++) {
        winding += cross[i][1];
        if (!winding) continue;
        for (let x = Math.max(0, Math.ceil(cross[i][0] - 0.5)); x + 0.5 < cross[i + 1][0]; x++) {
          if (x < w) out[r * w + x] = color;
        }
      }
    });
  }
  return out;
}

const mismatch = (a: Uint8Array, b: Uint8Array) => a.reduce((n, v, i) => n + +(v !== b[i]), 0);

function expectExact(res: GenResult, opt?: ContourOptions) {
  const svg = contourToSvg(res, PALETTE, opt);
  expect([...rasterize(svg, res.w, res.h)]).toEqual([...res.index]);
  return svg;
}

/** 頂点の集合 (始点・向きによらない比較用) */
const sorted = (pts: Point[]) => pts.map(String).sort();

describe("小さいマップの輪郭", () => {
  it("単色は全面の矩形だけになる", () => {
    expect(contourToSvg(map("000", "000"), PALETTE)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="3" height="2" viewBox="0 0 3 2"><rect width="3" height="2" fill="#000000"/></svg>',
    );
  });

  it("矩形の角を丸めない", () => {
    const rows = Array.from({ length: 16 }, (_, y) =>
      y >= 3 && y < 12 ? "0001111111110000" : "0".repeat(16),
    );
    // 地の色は外周も輪郭に数えるので、辺が長い 0 が全面の矩形になる
    const { base, shapes } = read(expectExact(map(...rows)));
    expect(base).toBe(0);
    expect(shapes).toHaveLength(1);
    expect(shapes[0].contours.map(sorted)).toEqual([
      sorted([
        [3, 3],
        [12, 3],
        [12, 12],
        [3, 12],
      ]),
    ]);
  });

  it("穴とその中の島を正しく塗る", () => {
    const res = map(
      "2222222222222",
      "2000000000002",
      "2000000000002",
      "2001111111002",
      "2001111111002",
      "2001100011002",
      "2001102011002",
      "2001100011002",
      "2001111111002",
      "2001111111002",
      "2000000000002",
      "2000000000002",
      "2222222222222",
    );
    expectExact(res);
  });

  it("1〜2 画素の島と 1 画素幅の線が消えない・痩せない", () => {
    expectExact(
      map(
        "000000000000",
        "010011000100",
        "000000000100",
        "001100000100",
        "001100000100",
        "000000100100",
        "011111110100",
        "000000100000",
        "000000000000",
      ),
    );
  });

  it("斜めに接する同じ色 (次数 4 の角) を塗り分ける", () => {
    expectExact(map("0011", "0011", "1100", "1100"));
    expectExact(map("0011", "0011", "2200", "2200"));
  });

  it("3 色が接する点を全色が頂点に持つ", () => {
    const rows = Array.from({ length: 12 }, (_, y) => (y < 6 ? "000000111111" : "222222222222"));
    const { base, shapes } = read(expectExact(map(...rows)));
    expect(shapes.map((s) => s.color)).toEqual([0, 1, 2].filter((c) => c !== base));
    for (const s of shapes) expect(s.contours.flat().map(String)).toContain("6,6");
  });

  it("地でない色どうしの境界の下に、先に塗る色の線を敷く", () => {
    const res = map("0000000", "0112200", "0112200", "0112200", "0000000");
    const svg = expectExact(res);
    const strokes = [...svg.matchAll(/<path [^>]*stroke="([^"]+)" d="([^"]*)"/g)];
    expect(strokes.map((m) => m[1])).toEqual([PALETTE[1]]);
    expect(sorted(readPath(strokes[0][2]).flat())).toEqual(
      sorted([
        [3, 1],
        [3, 4],
      ]),
    );
  });

  it("色の数を超える index (階調・未塗布) は例外にする", () => {
    expect(() => contourToSvg(map("005"), PALETTE)).toThrow(/no color/);
  });
});

/** 4 近傍でつながる同じ色の面 (画素番号の一覧) */
function faces({ w, h, index }: GenResult): number[][] {
  const seen = new Uint8Array(w * h);
  const out: number[][] = [];
  for (let i = 0; i < index.length; i++) {
    if (seen[i]) continue;
    seen[i] = 1;
    const face = [i];
    for (const p of face) {
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= index.length || seen[q] || index[q] !== index[p]) continue;
        seen[q] = 1;
        face.push(q);
      }
    }
    out.push(face);
  }
  return out;
}

describe("両端が弧の端にある 1px 幅の帯", () => {
  const strip = (w: number, h: number, color: (x: number, y: number) => number): GenResult => ({
    w,
    h,
    index: Uint8Array.from({ length: w * h }, (_, i) => color(i % w, Math.floor(i / w))),
  });
  const cases: [string, GenResult][] = [
    ["最下行", strip(30, 8, (x, y) => +(y === 7 && x >= 3 && x < 22))],
    ["最上行", strip(30, 8, (x, y) => +(y === 0 && x >= 3 && x < 22))],
    ["右端の列", strip(8, 30, (x, y) => +(x === 7 && y >= 3 && y < 22))],
    ["左端の列", strip(8, 30, (x, y) => +(x === 0 && y >= 3 && y < 22))],
    ["2 色の境目", strip(30, 8, (x, y) => (y === 4 && x >= 3 && x < 22 ? 1 : y > 4 ? 2 : 0))],
    [
      "傾き 0.4",
      strip(40, 24, (x, y) => +(x >= 4 && x < 34 && y === Math.floor(5 + (x - 4) * 0.4))),
    ],
    ["45 度", strip(32, 32, (x, y) => +(x === y && x >= 5 && x < 25))],
    [
      "斜めにつながる 2 本",
      strip(90, 8, (x, y) => +((y === 3 && x >= 2 && x < 42) || (y === 4 && x >= 42 && x < 82))),
    ],
  ];
  for (const [name, res] of cases) it(name, () => void expectExact(res));
});

describe("実プリセットの面", () => {
  // 1px 幅の帯がキャンバス端や 3 色の接点に挟まれる組
  const cases: [PresetKey, number, number][] = [
    ["woodland", 1024, 1],
    ["aor2", 1024, 1],
    ["cce", 512, 0.4],
    ["tigerstripe", 1024, 2],
  ];
  for (const [key, size, scale] of cases) {
    it(`${key} ${size}² / scale ${scale}: 4px 以上の面が消えない・半分以下にならない`, () => {
      const res = generate(key, size, size, 1234, scale);
      const palette = PALETTE.slice(0, PRESETS[key].colors.length);
      const drawn = rasterize(contourToSvg(res, palette, { tileable: true }), size, size);
      const shrunk = faces(res).filter(
        (f) => f.length >= 4 && f.filter((p) => drawn[p] === res.index[p]).length * 2 <= f.length,
      );
      expect(shrunk.map((f) => f.length)).toEqual([]);
    });
  }
});

describe("直線", () => {
  it("任意の傾きの直線が、途中の頂点を持たないか一直線に並ぶ", () => {
    const N = 200;
    for (const slope of [0, 0.07, 0.21, 0.5, 0.63, 1]) {
      const index = new Uint8Array(N * N);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) index[y * N + x] = +(y + 0.5 > 3.3 + slope * (x + 0.5));
      }
      const { shapes } = read(contourToSvg({ w: N, h: N, index }, PALETTE));
      const inner = shapes[0].contours
        .flat()
        .filter(([x, y]) => x > 0 && y > 0 && x < N && y < N)
        .map(([x, y]) => Math.abs(3.3 + slope * x - y) / Math.hypot(1, slope));
      expect(inner.length).toBeLessThanOrEqual(6);
      for (const d of inner) expect(d).toBeLessThan(0.35);
    }
  });
});

describe("タイルの端", () => {
  // 右下がりの境界が左右の端を横切り、画素化で 2px ずれた位置に達する
  const rows = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => +(y < (x < 8 ? 9 : 7) - ((x % 8) >> 2))).join(""),
  );
  const res = map(...rows);
  const edgeY = (svg: string, x: number) =>
    read(svg)
      .shapes.flatMap((s) => s.contours.flat())
      .filter((p) => p[0] === x && p[1] > 0 && p[1] < 16)
      .map((p) => p[1]);

  it("同じ境界が向かい合う端で同じ位置に来る", () => {
    expect([res.index[8 * 16], res.index[8 * 16 + 15]]).toEqual([1, 0]);
    const svg = contourToSvg(res, PALETTE, { tileable: true });
    expect(edgeY(svg, 0)).toEqual([7.5]);
    expect(edgeY(svg, 16)).toEqual([7.5]);
  });

  it("並べない出力では端を動かさない", () => {
    const svg = contourToSvg(res, PALETTE);
    expect(edgeY(svg, 0)).toEqual([9]);
    expect(edgeY(svg, 16)).toEqual([6]);
  });
});

describe("プリセット", () => {
  const byKind = new Map<string, PresetKey>();
  for (const key of Object.keys(PRESETS) as PresetKey[]) {
    const { kind, src } = PRESETS[key];
    // digsrc.js の登録が要る AOR は除く
    if (!byKind.has(kind) && !String(src).startsWith("aor")) byKind.set(kind, key);
  }

  it("対応の可否は階調の有無で決まる", () => {
    for (const [kind, key] of byKind) {
      const { index } = generate(key, 256, 256, 1234, 1);
      const flat = index.every((v) => v < PRESETS[key].colors.length);
      expect(svgSupported(PRESETS[key].kind), kind).toBe(flat);
    }
  });

  for (const [kind, key] of byKind) {
    if (!svgSupported(PRESETS[key].kind)) continue;
    it(`${kind} (${key}): 決定的で、形と面積を保つ`, () => {
      const res = generate(key, 512, 512, 1234, 1);
      const palette = PALETTE.slice(0, PRESETS[key].colors.length);
      const svg = toSvg(res, palette, true);
      expect(svg).toMatch(/^<svg [^>]*width="512" height="512" viewBox="0 0 512 512"/);
      if (res.grid) {
        expect(svg).toBe(gridToSvg(res, palette));
        return;
      }
      expect(toSvg(generate(key, 512, 512, 1234, 1), palette, true)).toBe(svg);
      const drawn = rasterize(svg, 512, 512);
      expect(mismatch(drawn, res.index) / drawn.length).toBeLessThan(0.02);
      palette.forEach((_, c) => {
        const area = (a: Uint8Array) => a.reduce((n, v) => n + +(v === c), 0);
        const want = area(res.index);
        expect(Math.abs(area(drawn) - want)).toBeLessThanOrEqual(want * 0.02);
      });
    });
  }
});
