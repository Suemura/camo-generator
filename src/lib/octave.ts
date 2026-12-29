// 端がつながるノイズと、布の質感 (fabric.ts と、そこから呼ぶ各ファイル) で共用する計算。
import { hash2 } from "@/core/paint.js";

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};
export const repeats = (mm: number, pitch: number, min = 1) =>
  Math.max(min, Math.round(mm / pitch));

/** 周期勾配ノイズの 1 オクターブ。1 行ぶんの格子を先に縦へ補間しておき、画素ごとの計算を横だけにする */
export class Octave {
  private nx: number;
  private ny: number;
  private amp: number;
  private cell: Int32Array;
  private dx: Float32Array;
  private sx: Float32Array;
  private slope: Float32Array;
  private base: Float32Array;
  /** 今いる格子の段と、その上下の勾配 (cos, sin の順に nx+1 個ずつ) */
  private band = -1;
  private top: Float32Array;
  private bottom: Float32Array;

  constructor(
    w: number,
    h: number,
    tile: { w: number; h: number },
    cellMm: readonly [number, number],
    amp: number,
    private seed: number,
  ) {
    this.nx = repeats(tile.w, cellMm[0], 2);
    this.ny = repeats(tile.h, cellMm[1], 2);
    // 画素より細かい揺らぎは標本化のたびに別の値になるので消す
    this.amp = amp * smooth(1, 3, Math.min(w / this.nx, h / this.ny));
    const active = this.amp > 0;
    this.cell = new Int32Array(active ? w : 0);
    this.dx = new Float32Array(this.cell.length);
    this.sx = new Float32Array(this.cell.length);
    for (let x = 0; x < this.cell.length; x++) {
      const g = ((x + 0.5) / w) * this.nx;
      this.cell[x] = Math.floor(g);
      this.dx[x] = g - this.cell[x];
      this.sx[x] = smooth(0, 1, this.dx[x]);
    }
    this.slope = new Float32Array(active ? this.nx + 1 : 0);
    this.base = new Float32Array(this.slope.length);
    this.top = new Float32Array(this.slope.length * 2);
    this.bottom = new Float32Array(this.slope.length * 2);
  }

  private gradients(j: number, out: Float32Array) {
    const n = this.nx + 1;
    for (let i = 0; i < n; i++) {
      const a = hash2(i % this.nx, j % this.ny, this.seed) * Math.PI * 2;
      out[i] = Math.cos(a);
      out[n + i] = Math.sin(a);
    }
  }

  add(v: number, out: Float32Array) {
    if (this.amp === 0) return;
    const { slope, base, cell, dx, sx, top, bottom } = this;
    const g = v * this.ny;
    const j = Math.floor(g);
    if (j !== this.band) {
      this.band = j;
      this.gradients(j, top);
      this.gradients(j + 1, bottom);
    }
    const dy = g - j;
    const sy = smooth(0, 1, dy);
    // 3.6 = 勾配ノイズの標準偏差をおよそ 1 に揃える係数
    const amp = this.amp * 3.6;
    const n = slope.length;
    for (let i = 0; i < n; i++) {
      slope[i] = amp * (top[i] * (1 - sy) + bottom[i] * sy);
      base[i] = amp * (top[n + i] * dy * (1 - sy) + bottom[n + i] * (dy - 1) * sy);
    }
    for (let x = 0; x < cell.length; x++) {
      const i = cell[x];
      const l = slope[i] * dx[x] + base[i];
      const r = slope[i + 1] * (dx[x] - 1) + base[i + 1];
      out[x] += l + (r - l) * sx[x];
    }
  }
}

export type Cells = [number | [number, number], number][];

/** 粗さ (mm) と強さの組を重ねたノイズ。1 行ずつ計算する */
export function octaves(
  w: number,
  h: number,
  tile: { w: number; h: number },
  list: Cells,
  seed: number,
) {
  return list.map(([cell, amp], i) => {
    const mm = typeof cell === "number" ? ([cell, cell] as const) : cell;
    return new Octave(w, h, tile, mm, amp, seed + i * 101);
  });
}

export function fillRow(list: Octave[], v: number, out: Float32Array) {
  out.fill(0);
  for (const o of list) o.add(v, out);
}
