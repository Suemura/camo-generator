// 布の質感: 着色済み RGBA に重ねる後処理 (docs/02-spec.md §3.9)。
// 形状 (index) には触れない純関数で、座標はすべて mm で定義する。画素数が違っても同じ布に見え、
// プレビューと書き出しの細かさが揃う。繰り返しは必ず画像の幅・高さを割り切る数に丸めるので、端もつながる。
import { hash2 } from "@/core/paint.js";
import { clothOf, clothSpec, type ShadedLayer, shadeLayers } from "./cloth";

export interface FabricSettings {
  /** 生地の種類。0 = なし、1 から CLOTHS の順 */
  cloth: number;
  /** 生地の凹凸の強さ 0..100。RELIEF_NORMAL で実物相当 */
  relief: number;
  /** リップストップ格子の強さ 0..100 */
  ripstop: number;
  /** 格子の間隔 (mm)。生地のリップストップと、重ねる格子の両方に使う */
  grid: number;
  /** 織り目の強さ 0..100 */
  weave: number;
  /** 褪色の強さ 0..100 */
  fade: number;
  /** 汚しの強さ 0..100 */
  soil: number;
}

export const RELIEF_NORMAL = 60;
export const FABRIC_OFF: FabricSettings = {
  cloth: 0,
  relief: RELIEF_NORMAL,
  ripstop: 0,
  grid: 6,
  weave: 0,
  fade: 0,
  soil: 0,
};
export const FABRIC_LIMITS = { strength: { min: 0, max: 100 }, grid: { min: 3, max: 20 } };

/** 格子の間隔が見た目に効くか */
export const usesGrid = (f: FabricSettings) => f.ripstop > 0 || clothOf(f.cloth) === "ripstop";

export const fabricActive = (f: FabricSettings) =>
  f.cloth > 0 || f.ripstop > 0 || f.weave > 0 || f.fade > 0 || f.soil > 0;

/**
 * URL の fx。例 c1d80g8f20s10 = リップストップ生地 / 凹凸 80% / 格子 8mm、褪色 20%、汚し 10%。無い項目は既定値。
 * r (格子) と w (織り) は生地を選べなかった頃の設定で、共有 URL のために同じ見た目で残す
 */
const URL_KEYS = {
  c: "cloth",
  d: "relief",
  r: "ripstop",
  g: "grid",
  w: "weave",
  f: "fade",
  s: "soil",
} as const;

export function serializeFabric(f: FabricSettings): string {
  if (!fabricActive(f)) return "";
  let out = "";
  for (const [key, name] of Object.entries(URL_KEYS)) {
    if (name === "grid" && !usesGrid(f)) continue;
    if (name === "relief" && f.cloth === 0) continue;
    if (f[name] !== FABRIC_OFF[name]) out += key + f[name];
  }
  return out;
}

export function parseFabric(v: string | null): FabricSettings {
  const f = { ...FABRIC_OFF };
  for (const m of (v ?? "").matchAll(/([a-z])(-?\d+(?:\.\d+)?)/g)) {
    const name = URL_KEYS[m[1] as keyof typeof URL_KEYS];
    if (!name) continue;
    if (name === "cloth") {
      f.cloth = clothOf(Number(m[2])) ? Number(m[2]) : 0;
      continue;
    }
    const { min, max } = name === "grid" ? FABRIC_LIMITS.grid : FABRIC_LIMITS.strength;
    f[name] = Math.min(max, Math.max(min, Math.round(Number(m[2])))) || min;
  }
  return f;
}

/** 3D では生地の凹凸を立体の陰影で出すので、柄のテクスチャには描き込まない */
export const withoutCloth = (l: FabricLayer): FabricLayer => ({
  ...l,
  settings: { ...l.settings, cloth: 0 },
});

/** 布ではなく塗装に重ねる質感。織りの格子と目は無く、褪色と汚れは拡大した柄の上でも実寸のままにする */
export const paintedLayer = (l: FabricLayer, scale: number): FabricLayer => ({
  ...l,
  settings: { ...l.settings, cloth: 0, ripstop: 0, weave: 0 },
  tile: { w: l.tile.w * scale, h: l.tile.h * scale },
});

export interface FabricLayer {
  settings: FabricSettings;
  seed: number;
  /** 画像 1 枚の物理サイズ (mm)。px モードでは 3D プレビューと同じ仮定の寸法 */
  tile: { w: number; h: number };
}

/** 綾の 1 リピート (経糸 3 本分, mm)。実物の薄手の綾は 1mm 前後だが、画面でも見えるよう厚手の綾の寸法にする */
const TWILL_MM = 2;
/** 織りの 1 リピートがこの px 数以下なら描かず、上の値で全量。中間の画素数で描くと画素格子とのモアレになる */
const TWILL_FADE_PX = [2.5, 4.5] as const;
const GRID_FADE_PX = [3, 7] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};
const repeats = (mm: number, pitch: number, min = 1) => Math.max(min, Math.round(mm / pitch));

/** 織り目が何割の強さで写るか (0 = 画素が足りず写らない)。UI の案内にも使う */
export function weaveVisibility(size: { w: number; h: number }, tile: { w: number; h: number }) {
  const px = Math.min(size.w / repeats(tile.w, TWILL_MM), size.h / repeats(tile.h, TWILL_MM));
  return smooth(TWILL_FADE_PX[0], TWILL_FADE_PX[1], px);
}

const LUT = 96;

/**
 * 2/1 綾織りの 1 リピート (経糸 3 × 緯糸 3) の陰影。経糸が 2 本の緯糸をまたぎ、またぐ位置が 1 本ずつずれて斜めの畝になる。
 * 糸の丸みと沈み込みを高さにして、左上からの光で陰影を付ける。画素の広さで平均してから引くので、縮小しても粒が立たない。
 */
function twillLut(footX: number, footY: number): Float32Array {
  const n = LUT;
  const yarn = n / 3;
  const height = new Float32Array(n * n);
  const bump = (t: number) => Math.sqrt(Math.max(0, 1 - t * t));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = Math.floor(x / yarn);
      const j = Math.floor(y / yarn);
      const tx = ((x + 0.5) / yarn - i) * 2 - 1;
      const ty = ((y + 0.5) / yarn - j) * 2 - 1;
      const phase = (i + j) % 3;
      if (phase === 0) height[y * n + x] = 0.55 * bump(ty * 0.95) * bump(tx * 0.8);
      else {
        // 2 目分の浮きを通した位置 -1..1
        const along = (phase === 1 ? ty - 1 : ty + 1) / 2;
        height[y * n + x] = bump(tx * 0.95) * (0.45 + 0.55 * bump(along));
      }
    }
  }
  const lit = new Float32Array(n * n);
  const d = Math.round(n / 24);
  let mean = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const h = height[y * n + x];
      const toLight = height[((y + n - d) % n) * n + ((x + n - d) % n)];
      const v = h * 0.8 + (h - toLight) * 0.7;
      lit[y * n + x] = v;
      mean += v / (n * n);
    }
  }
  for (let i = 0; i < lit.length; i++) lit[i] -= mean;
  return blurWrap(blurWrap(lit, footX * n, 1), footY * n, n);
}

/** 周期境界の三角フィルタ (半幅 = 1 画素)。箱フィルタより裾が低く、残りがモアレになりにくい */
function blurWrap(src: Float32Array, half: number, stride: number): Float32Array {
  const n = LUT;
  const r = Math.min(n * 4, Math.ceil(half));
  if (half <= 1) return src;
  const out = new Float32Array(src.length);
  const other = stride === 1 ? n : 1;
  for (let line = 0; line < n; line++) {
    for (let p = 0; p < n; p++) {
      let sum = 0;
      let weight = 0;
      for (let k = -r; k <= r; k++) {
        const w = Math.max(0, 1 - Math.abs(k) / half);
        sum += w * src[line * other + ((((p + k) % n) + n) % n) * stride];
        weight += w;
      }
      out[line * other + p * stride] = sum / weight;
    }
  }
  return out;
}

/**
 * リップストップの太い糸を横切る陰影。数 mm おきに太い糸を織り込むため線が盛り上がり、
 * 光の側が明るく反対側が影になり、脇の地が少し沈む。center は画素の中心、pxMm は画素の幅 (mm)。
 */
function ribShade(center: number, pxMm: number, pitch: number): number {
  const SUB = 24;
  let sum = 0;
  let weight = 0;
  for (let k = 0; k < SUB; k++) {
    const off = ((k + 0.5) / SUB) * 2 - 1;
    const w = 1 - Math.abs(off);
    // 半幅 1.5 画素で平均する。1 画素だと細い線の濃さが画素との位置関係で変わり、数本おきに縞が見える
    const at = center + off * 1.5 * pxMm;
    const d = at - (Math.floor(at / pitch) + 0.5) * pitch;
    const ridge = Math.exp(-(d * d) / 0.1);
    const groove = Math.exp(-((Math.abs(d) - 0.62) ** 2) / 0.05);
    sum += w * (ridge * (0.35 - 1.5 * d) - groove * 0.45);
    weight += w;
  }
  return (sum / weight) * smooth(GRID_FADE_PX[0], GRID_FADE_PX[1], pitch / pxMm);
}

/** 1 軸ぶんの陰影の表 */
function ribProfile(size: number, mm: number, spacing: number): Float32Array {
  const pitch = mm / repeats(mm, spacing);
  const pxMm = mm / size;
  return Float32Array.from({ length: size }, (_, i) => ribShade((i + 0.5) * pxMm, pxMm, pitch));
}

/** 格子線が、十分な画素数で描いたときの何割の濃淡で写るか (0 = 写らない)。UI の案内用 */
export function gridVisibility(
  size: { w: number; h: number },
  tile: { w: number; h: number },
  spacing: number,
) {
  const contrast = (pxMm: number, pitch: number) => {
    const N = 48;
    let sum = 0;
    let sq = 0;
    for (let i = 0; i < N; i++) {
      const v = ribShade(((i + 0.5) / N) * pitch, pxMm, pitch);
      sum += v / N;
      sq += (v * v) / N;
    }
    return Math.sqrt(Math.max(0, sq - sum * sum));
  };
  const axis = (px: number, mm: number) => {
    const pitch = mm / repeats(mm, spacing);
    return contrast(mm / px, pitch) / contrast(0.05, pitch);
  };
  return Math.min(axis(size.w, tile.w), axis(size.h, tile.h));
}

/** 周期勾配ノイズの 1 オクターブ。1 行ぶんの格子を先に縦へ補間しておき、画素ごとの計算を横だけにする */
class Octave {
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

/** 生地の表を画像の行と列で引く。at(v) で行を選び、x が列ごとの位置 */
function clothRows(l: ShadedLayer, w: number) {
  const index = (n: number, count: number, size: number) =>
    Int32Array.from({ length: n }, (_, i) => Math.floor((((i + 0.5) / n) * count * size) % size));
  return {
    ...l,
    x: index(w, l.count.w, l.w),
    row: 0,
    at(v: number) {
      this.row = Math.floor((v * l.count.h * l.h) % l.h) * l.w;
    },
  };
}

/** n 本の糸 1 本ごとの濃さの差 (0 中心)。1 画素に何本も入るときは平均する */
function yarnTone(px: number, n: number, slub: number, seed: number): Float32Array {
  const SUB = 8;
  return Float32Array.from({ length: px }, (_, i) => {
    let sum = 0;
    for (let k = 0; k < SUB; k++) {
      sum += hash2(Math.floor(((i + (k + 0.5) / SUB) / px) * n), 0, seed) - 0.5;
    }
    return (sum / SUB) * slub;
  });
}

/**
 * w×h の画像に質感を重ねる関数を作る。返り値は RGBA の帯 (幅は w、y0 行目から) をその場で書き換える。
 * 帯の切り方で結果は変わらないので、大きな書き出しは数十行ずつ処理できる。
 */
export function fabricPainter(w: number, h: number, layer: FabricLayer) {
  const { tile, seed } = layer;
  const s = layer.settings;
  const weave = (s.weave / 100) * weaveVisibility({ w, h }, tile);
  const rip = s.ripstop / 100;
  const fade = s.fade / 100;
  const soil = s.soil / 100;
  const noise = (salt: number, list: [number | [number, number], number][]) =>
    list.map(
      ([cell, amp], i) =>
        new Octave(
          w,
          h,
          tile,
          typeof cell === "number" ? [cell, cell] : cell,
          amp,
          (seed ^ salt) + i * 101,
        ),
    );

  // 織り目
  const rx = repeats(tile.w, TWILL_MM);
  const ry = repeats(tile.h, TWILL_MM);
  const lut = weave > 0 ? twillLut(rx / w, ry / h) : null;
  const lutX = new Uint8Array(w);
  for (let x = 0; x < w; x++) lutX[x] = Math.floor((((x + 0.5) / w) * rx * LUT) % LUT);
  // 糸 1 本ごとの太さのむら。織り目が完全に均一だと印刷した網点に見える
  const yarnMm = TWILL_MM / 3;
  const slub =
    weave > 0
      ? noise(0x51ab, [
          [[yarnMm, 24], 0.6],
          [[24, yarnMm], 0.6],
        ])
      : [];

  // 生地。陰影は 1 周期の表から引き、糸ごとの濃さと繊維のむらだけは画像全体で変える
  const kind = clothOf(s.cloth);
  const spec = kind && s.relief > 0 ? clothSpec(kind, tile, s.grid) : null;
  const relief = s.relief / RELIEF_NORMAL;
  const layers = spec ? shadeLayers(spec, { w, h }, tile).map((l) => clothRows(l, w)) : [];
  // 糸の向きが分かれる層 (織り) が写らない寸法では、糸の濃さの差も描かない
  const yarns = layers.at(-1);
  const threads = spec && yarns && layers.length === spec.layers.length ? spec : null;
  const tones = (axis: "w" | "h", px: number, salt: number) =>
    threads?.yarn && yarns
      ? yarnTone(px, yarns.count[axis] * yarns.yarns[axis], threads.slub, seed ^ salt)
      : new Float32Array(px);
  const warpTone = tones("w", w, 0x4a11);
  const weftTone = tones("h", h, 0x4a37);
  // 糸の浮き沈みと同じ割合で薄くする。むらだけが残ると、写らないはずの寸法でざらつく
  const tint = relief * (threads && yarns ? yarns.visible : 0);
  const strand = threads ? (threads.yarn || 1.7) / 3 : 0;
  const warpFibre = threads?.fibre ? noise(0x5b09, [[[strand, 4], threads.fibre]]) : [];
  const weftFibre = threads?.fibre ? noise(0x5b71, [[[4, strand], threads.fibre]]) : [];

  // リップストップ
  const ribX = rip > 0 ? ribProfile(w, tile.w, s.grid) : null;
  const ribY = rip > 0 ? ribProfile(h, tile.h, s.grid) : null;

  // 褪色: 大きな濃淡 (日焼け) + 洗いの斑。皺は折れた所だけ擦れて線状に白ける
  const fadeNoise =
    fade > 0
      ? noise(0x2f17, [
          [95, 0.6],
          [38, 0.4],
          [13, 0.35],
          [4, 0.3],
          [1.4, 0.4],
        ])
      : [];
  const creaseNoise =
    fade > 0
      ? noise(0x77e1, [
          [70, 1],
          [22, 0.3],
          [7, 0.1],
        ])
      : [];
  // 汚し: 広く付いた土埃 + 縁の立った染み + 跳ねた泥の粒
  const dustNoise =
    soil > 0
      ? noise(0x3c6d, [
          [80, 0.8],
          [32, 0.5],
          [12, 0.35],
          [4, 0.25],
          [1.5, 0.2],
        ])
      : [];
  const stainNoise =
    soil > 0
      ? noise(0x19c5, [
          [46, 0.9],
          [17, 0.4],
          [6, 0.12],
          [2, 0.06],
        ])
      : [];
  const speckNoise =
    soil > 0
      ? noise(0x64b3, [
          [3.2, 0.85],
          [1.3, 0.4],
        ])
      : [];

  const row = () => new Float32Array(w);
  const [warpRow, weftRow, slubRow, fadeRow, creaseRow, dustRow, stainRow, speckRow] = [
    row(),
    row(),
    row(),
    row(),
    row(),
    row(),
    row(),
    row(),
  ];
  const fill = (list: Octave[], v: number, out: Float32Array) => {
    out.fill(0);
    for (const o of list) o.add(v, out);
  };

  return (rgba: Uint8ClampedArray, y0 = 0) => {
    const rows = rgba.length / (w * 4);
    for (let r = 0; r < rows; r++) {
      const y = y0 + r;
      const v = (y + 0.5) / h;
      if (lut) fill(slub, v, slubRow);
      for (const l of layers) l.at(v);
      if (threads) {
        fill(warpFibre, v, warpRow);
        fill(weftFibre, v, weftRow);
      }
      if (fade > 0) {
        fill(fadeNoise, v, fadeRow);
        fill(creaseNoise, v, creaseRow);
      }
      if (soil > 0) {
        fill(dustNoise, v, dustRow);
        fill(stainNoise, v, stainRow);
        fill(speckNoise, v, speckRow);
      }
      const lutY = Math.floor((v * ry * LUT) % LUT) * LUT;
      const rib = ribY ? ribY[y] : 0;
      for (let x = 0, o = r * w * 4; x < w; x++, o += 4) {
        let R = rgba[o];
        let G = rgba[o + 1];
        let B = rgba[o + 2];
        const line = ribX ? ribX[x] + rib : 0;
        if (fade > 0) {
          // 染料が抜けると彩度が落ち、暗い色ほど白茶けた生地の色へ寄る。明るい色は彩度だけが落ちる
          const c = creaseRow[x] * 11;
          const a = clamp01(fade * (0.66 + 0.17 * fadeRow[x] + 0.2 / (1 + c * c) + 0.25 * line));
          const lum = 0.299 * R + 0.587 * G + 0.114 * B;
          const gray = 0.55 * a;
          const lift = 0.5 * a * Math.max(0, 1 - lum / 210);
          R += (lum - R) * gray;
          G += (lum - G) * gray;
          B += (lum - B) * gray;
          R += (208 - R) * lift;
          G += (202 - G) * lift;
          B += (188 - B) * lift;
        }
        if (soil > 0) {
          // 乾いた土は暗い生地では明るく、明るい生地では暗く見えるので、土の色へ寄せる
          const dust = soil * 0.55 * smooth(0.9 - 1.6 * soil, 2.4 - 1.2 * soil, dustRow[x]);
          R += (126 - R) * dust;
          G += (106 - G) * dust;
          B += (80 - B) * dust;
          // 染みは乾くとき縁に汚れが集まり、輪郭が濃くなる
          const e = stainRow[x] - (1.9 - 0.9 * soil);
          const stain =
            soil * (0.2 * smooth(-0.06, 0.3, e) + 0.14 * Math.exp(-((e - 0.06) ** 2) / 0.006));
          const speck =
            soil *
            0.45 *
            smooth(2.1 - 0.5 * soil, 2.5 - 0.5 * soil, speckRow[x] + 0.35 * dustRow[x]);
          const k = clamp01(stain + speck);
          R += (72 - R) * k;
          G += (54 - G) * k;
          B += (34 - B) * k;
        }
        let shade = 0;
        if (lut) shade += weave * (0.6 * lut[lutY + lutX[x]] + 0.035 * slubRow[x]);
        if (rip > 0) shade += rip * 0.42 * line;
        let gloss = 0;
        for (const l of layers) {
          const at = l.row + l.x[x];
          shade += relief * l.shade[at];
          gloss += relief * l.gloss[at];
        }
        if (yarns && tint > 0) {
          const warp = yarns.over[yarns.row + yarns.x[x]];
          const tone = warp * (warpTone[x] + warpRow[x]) + (1 - warp) * (weftTone[y] + weftRow[x]);
          shade += tint * tone;
        }
        // 地の色に比例する陰影だけでは黒い布の糸が見えない。実物は表面の照りで見えるので、
        // 真っ黒に近い色だけ照りを強める (明度 64 で通常に戻る)
        const dark = Math.max(0, 1 - (0.299 * R + 0.587 * G + 0.114 * B) / 64);
        const sheen = 20 + 80 * dark * dark;
        rgba[o] = R + shade * (R + sheen) + gloss;
        rgba[o + 1] = G + shade * (G + sheen) + gloss;
        rgba[o + 2] = B + shade * (B + sheen) + gloss;
      }
    }
  };
}
