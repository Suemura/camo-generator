// 高さの場から陰影を付ける計算。使い込み (wear.ts) としわ (wrinkle.ts) が 1 行ずつ使う。
import { LIGHT } from "./cloth";
import { type Cells, fillRow, type Octave, repeats, smooth } from "./octave";

type Row = Float32Array;
type Size = { w: number; h: number };

/** 高さと、それを求める途中で出た値 (使い道は種類ごと) */
export interface Line {
  height: Row;
  a: Row;
  b: Row;
  c: Row;
}

/** shade に陰影を書く関数を作る */
export function reliefRows(w: number, h: number, tile: Size, shade: Row) {
  const row = () => new Float32Array(w);
  const px = { w: tile.w / w, h: tile.h / h };
  // 傾きは決まった幅で測る。画素ごとの差にすると、画素数で陰影の強さが変わる
  const stepX = Math.max(1, Math.round(0.2 / px.w));
  const stepY = Math.min(16, Math.max(1, Math.round(0.2 / px.h)));
  // 上下の行は次の行でも使うので、計算した行を必要な本数だけ取っておく
  const lines = Array.from({ length: stepY * 2 + 1 }, () => ({
    y: Number.NaN,
    height: row(),
    a: row(),
    b: row(),
    c: row(),
  }));
  const [slopeX, slopeY] = [row(), row()];
  /** 高さ (mm) の行から傾きを求めて陰影を足し、その行を返す。draw は line を埋める */
  const relief = (y: number, draw: (v: number, line: Line) => void, gain: number): Line => {
    const at = (q: number) => {
      const line = lines[((q % lines.length) + lines.length) % lines.length];
      if (line.y !== q) {
        draw((((q % h) + h) % h) / h + 0.5 / h, line);
        line.y = q;
      }
      return line;
    };
    const [before, here, after] = [at(y - stepY).height, at(y), at(y + stepY).height];
    for (let x = 0; x < w; x++) {
      const l = here.height[x >= stepX ? x - stepX : x - stepX + w];
      const r = here.height[x + stepX < w ? x + stepX : x + stepX - w];
      const gx = (r - l) / (2 * stepX * px.w);
      const gy = (after[x] - before[x]) / (2 * stepY * px.h);
      slopeX[x] = gx;
      slopeY[x] = gy;
      const n = Math.sqrt(gx * gx + gy * gy + 1);
      shade[x] = gain * ((-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / (n * LIGHT[2]) - 1);
    }
    return here;
  };
  return { relief, slopeX, slopeY };
}

/** 折れじわ。ノイズが 0 を横切る線で面の傾きが切り替わり、稜線と谷になる */
const CREASES = [
  [1, 1],
  [0.55, 0.5],
  [0.3, 0.22],
  [0.16, 0.09],
] as const;

/** 周期ノイズの升目の実際の大きさ (mm)。端をつなぐため、小さい・細長い寸法では指定より縮む */
export const cellSize = (tile: Size, cell: number) =>
  Math.min(tile.w / repeats(tile.w, cell, 2), tile.h / repeats(tile.h, cell, 2));

/** しわの高さ (mm) と、稜線の擦れ具合 (0..1) */
export function creaseField(
  w: number,
  tile: Size,
  noise: (salt: number, list: Cells) => Octave[],
  cell: number,
  salt: number,
) {
  const folds = CREASES.map(([scale, amp], i) => ({
    noise: noise(salt + i * 977, [[cell * scale, 1]]),
    // 高さも実際の升目に合わせ、寸法によらずしわの傾きを保つ
    amp: amp * cellSize(tile, cell * scale) * 0.06 * (i % 2 ? -1 : 1),
    weight: amp,
  }));
  // 稜線は同じ強さで続かず、擦れた所だけ白く途切れる
  const rub = noise(salt + 71, [
    [16, 0.8],
    [4, 0.6],
    [1.2, 0.4],
  ]);
  const n = new Float32Array(w);
  return (v: number, { height, a: crest, b: patch }: Line) => {
    height.fill(0);
    crest.fill(0);
    for (const f of folds) {
      fillRow(f.noise, v, n);
      for (let x = 0; x < w; x++) {
        const q = n[x] * n[x];
        height[x] += f.amp * Math.sqrt(q + 0.012);
        crest[x] += f.weight / (1 + q * 1800);
      }
    }
    fillRow(rub, v, patch);
    for (let x = 0; x < w; x++) crest[x] *= smooth(-0.9, 1.3, patch[x]);
  };
}
