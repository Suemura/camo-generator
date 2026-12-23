// PBR 補助マップ: index マップ → ハイト (16bit) / ノーマル (8bit)。
// 入力は index と色数だけで、パレットを受け取らない (色を変えてもマップは変わらない)。
// 8192² でも作業メモリが行数分で済むよう、上から順に帯で返す。
import { blendIndex } from "@/core/camo.js";
import { encodePng } from "./png";

export type ReliefMap = "height" | "normal";

export interface ReliefSettings {
  /** スロットごとの高さ 0..100。null = 既定 (defaultHeights) */
  heights: number[] | null;
  /** 段差を渡りきる幅 (出力 px、偶数)。最小の 2 は縁をならさない */
  edge: number;
  /** 高さの差 100 を縁の幅で登る斜面の平均の傾き (1 = 45°) */
  strength: number;
  /** ノーマルの Y の向き。gl = 上向きが正 (three.js / glTF)、dx = 下向きが正 */
  y: "gl" | "dx";
}

export interface ReliefSource {
  w: number;
  h: number;
  index: Uint8Array;
}

export interface ReliefOptions extends Omit<ReliefSettings, "heights"> {
  heights: number[];
  /** true なら端を反対側へ回り込ませる。false なら端の値を外へ延ばす */
  tileable: boolean;
}

export const RELIEF_LIMITS = {
  edge: { min: 2, max: 64, step: 2 },
  strength: { min: 0.1, max: 4, step: 0.1 },
};

const H_MAX = 65535;

/**
 * 既定の高さ: スロット順に等間隔。PRESETS の色はおおむね地色から上に載る色の順に並ぶので、
 * 版を刷り重ねたインクの厚み (地が低く、後の版ほど高い) に対応する。
 * 明度から決めると、パレットを変えたときに形が変わってしまう。
 */
export function defaultHeights(n: number): number[] {
  return Array.from({ length: n }, (_, i) => (n > 1 ? Math.round((i / (n - 1)) * 100) : 0));
}

/** index の値 → 高さ 0..65535。多層グラデーション系の「2 色の中間」は高さも同じ割合の中間にする */
export function heightTable(heights: number[]): Int32Array {
  const n = heights.length;
  const t = new Int32Array(256);
  for (let i = 0; i < n; i++) t[i] = Math.round((heights[i] / 100) * H_MAX);
  // 復号の規則は core の toRGBA と同じ (Uint8 に収まる 7 色以下、11 段)
  if (n <= 7) {
    for (let lo = 0; lo < n; lo++) {
      for (let hi = lo + 1; hi < n; hi++) {
        for (let s = 1; s <= 11; s++) {
          t[blendIndex(n, lo, hi, s)] = Math.round(t[lo] + ((t[hi] - t[lo]) * s) / 12);
        }
      }
    }
  }
  return t;
}

/**
 * 段差をならした高さを 1 行ずつ渡す。y は -1..h、各行は x = -1..w の w + 2 個 (微分で両隣を使うため)。
 * 幅 r の箱を縦横 2 回ずつ重ねた三角形の重みで、段差は幅 2r の S 字になる。
 * 移動和をすべて整数で持つので誤差が溜まらず、平らな所と、タイルの両端は厳密に一致する。
 */
function* smoothRows(
  src: ReliefSource,
  table: Int32Array,
  r: number,
  tileable: boolean,
): Generator<Float64Array> {
  const { w, h, index } = src;
  const cols = w + 2;
  const at = (i: number, n: number) =>
    tileable ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
  const ext = Int32Array.from({ length: cols + 2 * (r - 1) }, (_, i) => at(i - r, w));
  const line = new Int32Array(ext.length);
  const half = new Int32Array(cols + r - 1);
  // ここから先の和は 32bit を超えうる。3D プレビューでは拡大した画像に貼るため、縁が設定の上限より広くなる
  const blur = new Float64Array(cols);
  const ring1 = Array.from({ length: r }, () => new Float64Array(cols));
  const ring2 = Array.from({ length: r }, () => new Float64Array(cols));
  const sum1 = new Float64Array(cols);
  const sum2 = new Float64Array(cols);
  const out = new Float64Array(cols);
  const scale = 1 / (r ** 4 * H_MAX);

  // 1 段目は過去 r 行、2 段目は未来側へ r 行。r - 1 行先まで読むと y の行が決まる
  for (let i = 0; i < h + 2 * r; i++) {
    const row = at(i - r, h) * w;
    for (let x = 0; x < line.length; x++) line[x] = table[index[row + ext[x]]];
    box(line, half, r);
    box(half, blur, r);
    const a = ring1[i % r];
    const b = ring2[i % r];
    for (let x = 0; x < cols; x++) {
      sum1[x] += blur[x] - a[x];
      a[x] = blur[x];
      sum2[x] += sum1[x] - b[x];
      b[x] = sum1[x];
    }
    if (i < 2 * r - 2) continue;
    for (let x = 0; x < cols; x++) out[x] = sum2[x] * scale;
    yield out;
  }
}

function box(src: Int32Array, dst: Int32Array | Float64Array, r: number) {
  let s = 0;
  for (let i = 0; i < r - 1; i++) s += src[i];
  for (let i = 0; i < dst.length; i++) {
    s += src[i + r - 1];
    dst[i] = s;
    s -= src[i];
  }
}

const enc = (v: number) => Math.round(v * 127.5 + 127.5);

/** マップの画素を上から帯で返す。height = 16bit グレースケール (ビッグエンディアン)、normal = RGB 8bit */
export function* reliefStrips(
  src: ReliefSource,
  map: ReliefMap,
  opt: ReliefOptions,
  stripRows = 64,
): Generator<Uint8Array> {
  const { w, h } = src;
  const rowBytes = w * (map === "height" ? 2 : 3);
  const slope = (opt.strength * opt.edge) / 2; // 中央差分の 1/2 を含む
  const up = opt.y === "dx" ? -1 : 1;
  let prev = new Float64Array(w + 2);
  let cur = new Float64Array(w + 2);
  let strip = new Uint8Array(0);
  let y = -2; // 次に届く行から見て 1 つ前。ノーマルは上下の行が揃ってから出す
  for (const next of smoothRows(src, heightTable(opt.heights), opt.edge / 2, opt.tileable)) {
    if (y >= 0 && y < h) {
      const r = y % stripRows;
      if (r === 0) strip = new Uint8Array(Math.min(stripRows, h - y) * rowBytes);
      let o = r * rowBytes;
      if (map === "height") {
        for (let x = 1; x <= w; x++) {
          const v = Math.round(cur[x] * H_MAX);
          strip[o++] = v >> 8;
          strip[o++] = v & 255;
        }
      } else {
        for (let x = 1; x <= w; x++) {
          const nx = (cur[x - 1] - cur[x + 1]) * slope;
          // 画像の下へ高くなる面は、上を向く
          const ny = (next[x] - prev[x]) * slope * up;
          const k = 1 / Math.sqrt(nx * nx + ny * ny + 1);
          strip[o++] = enc(nx * k);
          strip[o++] = enc(ny * k);
          strip[o++] = enc(k);
        }
      }
      if (r === stripRows - 1 || y === h - 1) yield strip;
    }
    const spare = prev;
    prev = cur;
    cur = spare;
    cur.set(next);
    y++;
  }
}

/** PNG にする。値は線形のデータなので、色空間の情報 (sRGB / gAMA) は付けない */
export function encodeRelief(
  src: ReliefSource,
  map: ReliefMap,
  opt: ReliefOptions,
  dpi?: number,
  onProgress?: (fraction: number) => void,
): Promise<Blob> {
  const { w, h } = src;
  function* strips() {
    let done = 0;
    for (const s of reliefStrips(src, map, opt)) {
      yield s;
      done += s.length;
      onProgress?.(done / (w * h * (map === "height" ? 2 : 3)));
    }
  }
  return encodePng(
    { w, h, dpi, ...(map === "height" ? { bits: 16, channels: 1 } : { bits: 8, channels: 3 }) },
    strips(),
  );
}

export function reliefFilename(imageName: string, map: ReliefMap, y: ReliefSettings["y"]): string {
  return imageName.replace(/\.png$/, map === "height" ? "-height.png" : `-normal-${y}.png`);
}

/** 3D プレビュー用のノーマル (RGBA) */
export function normalRgba(src: ReliefSource, opt: ReliefOptions): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(src.w * src.h * 4);
  let o = 0;
  for (const s of reliefStrips(src, "normal", opt)) {
    for (let i = 0; i < s.length; i += 3) {
      out[o++] = s[i];
      out[o++] = s[i + 1];
      out[o++] = s[i + 2];
      out[o++] = 255;
    }
  }
  return out;
}
