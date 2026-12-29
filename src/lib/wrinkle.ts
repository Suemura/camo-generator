// しわ: 布全体のうねりに当たる光と影。模様も汚れも織り目もまとめて明暗だけを変える。fabric.ts が 1 行ずつ呼ぶ。
import { type Cells, fillRow, octaves, repeats } from "./octave";
import { cellSize, creaseField, type Line, reliefRows } from "./relief";

/** 並び順が URL の番号 (1 から)。共有 URL が変わるので、並べ替えず末尾に足す */
export const WRINKLES = ["fold", "crumple"] as const;
export type WrinkleKind = (typeof WRINKLES)[number];

/** 畳んだときの折り目の間隔 (mm) と、折り目から平らに戻るまでの幅 */
const FOLD = { pitch: 100, ease: 9, height: 3.4 };

/** at(y) で light (明るさの増減) と、深さを掛ける前の傾きを y 行目に更新する。amount は 1 で標準の強さ */
export function wrinklePainter(
  kind: WrinkleKind,
  w: number,
  h: number,
  layer: { tile: { w: number; h: number }; seed: number },
  amount: number,
) {
  const { tile, seed } = layer;
  const noise = (salt: number, list: Cells) => octaves(w, h, tile, list, seed ^ salt);
  const light = new Float32Array(w);
  const { relief, slopeX, slopeY } = reliefRows(w, h, tile, light);
  let draw: (v: number, line: Line) => void;

  if (kind === "fold") {
    // 畳みじわ: 縦横の折り目が山と谷を繰り返す (本数が奇数なら端で同じ向きが続く)。手で畳んだ線なので少し揺れる
    const nx = repeats(tile.w, FOLD.pitch);
    const ny = repeats(tile.h, FOLD.pitch);
    const sway = noise(0x2c19, [
      [40, 0.8],
      [14, 0.35],
    ]);
    const uneven = noise(0x4d2b, [[60, 0.25]]);
    const soft = creaseField(w, tile, noise, 70, 0x1b47);
    const ridge = (t: number, n: number, pitch: number, off: number) => {
      // 間隔が狭い寸法では、折り目の幅と高さも一緒に縮める
      const k = Math.min(1, pitch / FOLD.pitch);
      const from = Math.floor(t);
      let sum = 0;
      // 両隣の折り目を足す。近い方だけにすると、向きが逆の折り目の中間に段差の線が出る
      for (let at = from; at <= from + 1; at++) {
        const d = (t - at) * pitch + k * off;
        const sign = ((at % n) + n) % 2 ? -1 : 1;
        sum += sign * Math.exp(-Math.sqrt(d * d + 2) / (k * FOLD.ease));
      }
      return k * FOLD.height * sum;
    };
    draw = (v, line) => {
      soft(v, line);
      fillRow(sway, v, line.b);
      fillRow(uneven, v, line.c);
      for (let x = 0; x < w; x++) {
        // 折り目が画像の端に重ならないよう、少しずらす
        const a = ridge(((x + 0.5) / w) * nx + 0.18, nx, tile.w / nx, line.b[x]);
        const b = ridge(v * ny + 0.32, ny, tile.h / ny, line.b[x]);
        line.height[x] = (a + b) * (0.9 + line.c[x]) + 0.35 * line.height[x];
      }
    };
  } else {
    // もみじわ: 大小の折れ線が面を分け、面ごとに向きが変わる
    const field = creaseField(w, tile, noise, 80, 0x5a33);
    const middle = 0.04 * cellSize(tile, 80);
    draw = (v, line) => {
      field(v, line);
      for (let x = 0; x < w; x++) line.height[x] = 1.1 * (line.height[x] - middle);
    };
  }

  return {
    light,
    slopeX,
    slopeY,
    at(y: number) {
      const { height } = relief(y, draw, 0.95);
      for (let x = 0; x < w; x++) {
        // 谷は周りの面に光を遮られて暗い
        const l = amount * (light[x] + 0.035 * height[x]);
        light[x] = Math.min(0.6, Math.max(-0.8, l));
      }
    },
  };
}
