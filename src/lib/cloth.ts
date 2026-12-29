// 生地の種類ごとの形 (糸の浮き沈み・縫い目)。画面と書き出しの陰影 (fabric.ts) と 3D の法線マップが同じ高さから作られる。
// 1 周期ぶんを mm で定義し、周期の数を画像の大きさに合わせて丸めるので、端は必ずつながる。
import { hash2 } from "@/core/paint.js";

/** 並び順が URL の番号 (1 から)。共有 URL が変わるので、並べ替えず末尾に足す */
export const CLOTHS = ["ripstop", "twill", "hbt", "canvas", "cordura", "knit", "quilt"] as const;
export type ClothKind = (typeof CLOTHS)[number];
export const clothOf = (id: number): ClothKind | null => CLOTHS[id - 1] ?? null;

/** 光を散らす粗さ (0 = 鏡、1 = つや消し)。ナイロンは糸の表面が照り、綿は毛羽で散る。3D とラフネスマップが使う */
export const CLOTH_ROUGHNESS: Record<ClothKind, number> = {
  ripstop: 0.85,
  twill: 0.97,
  hbt: 0.97,
  canvas: 0.97,
  cordura: 0.62,
  knit: 1,
  quilt: 0.6,
};

type Size = { w: number; h: number };
/** 位置 (mm) → 高さ (mm)、経糸が上に出ているか (1 / 0)、染まり方の違い (地の色に足す割合) */
type Relief = (x: number, y: number) => readonly [number, number, number?];

interface ClothLayer {
  /** 1 周期 (mm) と、画像に入る周期の数 */
  period: Size;
  count: Size;
  /** これが数 px を下回ると画素格子とのモアレになる、いちばん細かい繰り返し (mm) */
  fine: number;
  /** 描くのに要る細かさ (1mm あたりの標本数) */
  res: number;
  /** 傾きを測る幅 (mm)。標本の細かさで陰影が変わらないよう固定する */
  step: number;
  relief: Relief;
}

export interface ClothSpec {
  layers: ClothLayer[];
  /** 糸 1 本の幅 (mm)。編み地は糸が縦横に分かれないので 0 */
  yarn: number;
  /** 糸ごとの濃さの差と、糸の中の繊維のむら */
  slub: number;
  fibre: number;
  /** 陰影を付けるときの高さの倍率と、照りの強さ */
  relief: number;
  gloss: number;
}

const mod = (v: number, n: number) => ((v % n) + n) % n;
const bump = (t: number) => Math.sqrt(Math.max(0, 1 - t * t));
const smooth = (lo: number, hi: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const repeats = (mm: number, pitch: number) => Math.max(1, Math.round(mm / pitch));

/**
 * 織物。up(i, j) = 経糸 i が緯糸 j の上を通るか。
 * 続けて浮く区間は平らに、下へ潜る端だけ丸く落とすので、浮きの長さの違いが組織の模様として見える
 */
function weave(yarn: number, nx: number, ny: number, up: (i: number, j: number) => boolean) {
  const over = Array.from({ length: nx * ny }, (_, k) => up(k % nx, Math.floor(k / nx)));
  const at = (i: number, j: number) => over[mod(j, ny) * nx + mod(i, nx)];
  const relief: Relief = (x, y) => {
    const i = Math.floor(x / yarn);
    const j = Math.floor(y / yarn);
    const a = (x / yarn - i) * 2 - 1;
    const b = (y / yarn - j) * 2 - 1;
    const warp = at(i, j);
    const goesOn = warp ? at(i, b < 0 ? j - 1 : j + 1) : !at(a < 0 ? i - 1 : i + 1, j);
    const across = warp ? a : b;
    const along = warp ? b : a;
    const h = bump(across * 0.96) * (0.35 + 0.65 * (goesOn ? 1 : bump(along)));
    return [h * 0.5 * yarn, warp ? 1 : 0];
  };
  return { period: { w: yarn * nx, h: yarn * ny }, relief };
}

/** 周期 nx × ny 格子の勾配ノイズ。u, v は 0 以上 1 未満 (1 で 1 周期)、標準偏差はおよそ 1 */
function wrapNoise(nx: number, ny: number, seed: number) {
  const cos = new Float32Array(nx * ny);
  const sin = new Float32Array(nx * ny);
  for (let k = 0; k < cos.length; k++) {
    const a = hash2(k % nx, Math.floor(k / nx), seed) * Math.PI * 2;
    cos[k] = Math.cos(a);
    sin[k] = Math.sin(a);
  }
  return (u: number, v: number) => {
    const x = u * nx;
    const y = v * ny;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const a = x - i;
    const b = y - j;
    const i1 = (i + 1) % nx;
    const j0 = j * nx;
    const j1 = ((j + 1) % ny) * nx;
    const sa = smooth(0, 1, a);
    const tl = cos[j0 + i] * a + sin[j0 + i] * b;
    const tr = cos[j0 + i1] * (a - 1) + sin[j0 + i1] * b;
    const bl = cos[j1 + i] * a + sin[j1 + i] * (b - 1);
    const br = cos[j1 + i1] * (a - 1) + sin[j1 + i1] * (b - 1);
    const top = tl + (tr - tl) * sa;
    const bottom = bl + (br - bl) * sa;
    return 3.6 * (top + (bottom - top) * smooth(0, 1, b));
  };
}

const plain = (i: number, j: number) => (i + j) % 2 === 0;
const scaled =
  (r: Relief, k: number): Relief =>
  (x, y) => {
    const [h, over] = r(x, y);
    return [h * k, over];
  };

/** キルティングの波の 1 山の長さと、縫い目の間隔・振れ幅 (mm)。ポンチョライナーの波形ステッチ */
const QUILT = { wave: 50, row: 37.5, swing: 7 };

/** 中綿のふくらみと、縫い目に寄る細かいひだ、糸の点線 */
function quilting(waves: number, rows: number): Relief {
  const w = QUILT.wave * waves;
  const h = QUILT.row * rows;
  const fold = wrapNoise(Math.round(w / 5), Math.max(2, Math.round(h / 30)), 21);
  const pucker = wrapNoise(Math.round(w / 2.4), Math.max(2, Math.round(h / 20)), 22);
  const q = (2 * Math.PI) / QUILT.wave;
  return (x, y) => {
    const ph = (y + QUILT.swing * Math.sin(q * x)) / QUILT.row;
    const slope = Math.hypot(1, QUILT.swing * q * Math.cos(q * x));
    const d = (Math.abs(mod(ph + 0.5, 1) - 0.5) * QUILT.row) / slope;
    const puff = 3.4 * (1 - Math.exp(-d / 5.5));
    const gather = Math.exp(-d / 6) * (0.6 * fold(x / w, y / h) + 0.33 * pucker(x / w, y / h));
    // 縫い目は地が沈んで暗く、縫い糸だけが明るく浮く
    const stitch = mod((x / QUILT.wave) * 17, 1) < 0.68 ? Math.exp(-((d / 0.45) ** 2)) : 0;
    const seam = Math.exp(-((d / 0.8) ** 2));
    return [puff + gather + 0.3 * stitch, 0, 0.75 * stitch - 0.3 * seam];
  };
}

/** tile (mm) の画像に敷き詰めた生地。grid はリップストップの格子の間隔 (mm) */
export function clothSpec(kind: ClothKind, tile: Size, grid: number): ClothSpec {
  const fit = (p: { period: Size; relief: Relief }, fine: number, yarn: number): ClothLayer => ({
    ...p,
    count: { w: repeats(tile.w, p.period.w), h: repeats(tile.h, p.period.h) },
    fine,
    res: 32 / yarn,
    step: yarn / 16,
  });
  const base = (yarn: number, k: number) => {
    const p = weave(yarn, 2, 2, plain);
    return fit({ ...p, relief: scaled(p.relief, k) }, yarn * 2, yarn);
  };
  switch (kind) {
    case "ripstop": {
      // 薄い平織りに、2 本ずつ引き揃えた太い糸を格子に織り込む。糸の脇は引かれて沈む
      const line = (v: number) => {
        const d = v - grid / 2;
        const cord = Math.exp(-(((d - 0.42) / 0.26) ** 2)) + Math.exp(-(((d + 0.42) / 0.26) ** 2));
        return 0.26 * cord - 0.09 * Math.exp(-(((Math.abs(d) - 1.15) / 0.35) ** 2));
      };
      const cords: Relief = (x, y) => {
        const [a, b] = [line(x), line(y)];
        return [Math.max(a, b) + 0.25 * Math.min(a, b), 0];
      };
      return {
        layers: [
          {
            ...fit({ period: { w: grid, h: grid }, relief: cords }, grid / 2, 1),
            res: 16,
            step: 0.12,
          },
          base(0.5, 0.8),
        ],
        yarn: 0.5,
        slub: 0.12,
        fibre: 0,
        relief: 0.9,
        gloss: 0.05,
      };
    }
    case "twill": {
      // 3/1 の綾。経糸の長い浮きが 1 本ずつずれて斜めの畝になる
      const p = weave(0.6, 4, 4, (i, j) => (i + j) % 4 !== 0);
      const layers = [fit(p, 2.4, 0.6)];
      return { layers, yarn: 0.6, slub: 0.14, fibre: 0.05, relief: 0.75, gloss: 0.03 };
    }
    case "hbt": {
      // 杉綾。12 本ごとに綾の向きを折り返し、境目には溝が通る
      const yarn = 0.83;
      const p = weave(yarn, 24, 4, (i, j) => ((i < 12 ? i : 23 - i) + j) % 4 >= 2);
      const relief: Relief = (x, y) => {
        const [h, over] = p.relief(x, y);
        const edge = mod(x / yarn + 6, 12) - 6;
        return [h - 0.05 * Math.exp(-((edge / 0.35) ** 2)), over];
      };
      const layers = [fit({ ...p, relief }, yarn * 4, yarn)];
      return { layers, yarn, slub: 0.14, fibre: 0.05, relief: 0.8, gloss: 0.03 };
    }
    case "canvas":
      // 帆布: 太さの揃わない綿糸の平織り
      return { layers: [base(1.1, 1)], yarn: 1.1, slub: 0.45, fibre: 0.12, relief: 0.75, gloss: 0 };
    case "cordura": {
      // バリスティックナイロン: 2 本ずつ束ねた太い糸の斜子織り。繊維が長く、糸の山が照る
      const p = weave(0.85, 4, 4, (i, j) => plain(i >> 1, j >> 1));
      const layers = [fit({ ...p, relief: scaled(p.relief, 1.5) }, 3.4, 0.85)];
      return { layers, yarn: 0.85, slub: 0.3, fibre: 0.1, relief: 0.7, gloss: 0.16 };
    }
    case "knit": {
      // 天竺編み: V 字の編み目が縦に連なる
      const period = { w: 1.7, h: 1.35 };
      const loops: Relief = (x, y) => {
        const s = Math.abs(x / period.w - 0.5) * 2;
        const p = mod(y / period.h - s * 0.95, 1) - 0.5;
        const body = Math.max(0, 1 - (p / 0.5) ** 2) * Math.max(0, 1 - ((s - 0.5) / 0.56) ** 2);
        return [0.55 * Math.sqrt(body), 1];
      };
      const layers = [fit({ period, relief: loops }, period.h, 0.85)];
      return { layers, yarn: 0, slub: 0, fibre: 0.07, relief: 0.8, gloss: 0 };
    }
    case "quilt": {
      // ひだの繰り返しが目立たないよう、割り切れる範囲で数山をまとめて 1 周期にする
      const total = { w: repeats(tile.w, QUILT.wave), h: repeats(tile.h, QUILT.row) };
      const waves = [3, 2, 1].find((n) => total.w % n === 0) ?? 1;
      const rows = [2, 1].find((n) => total.h % n === 0) ?? 1;
      return {
        layers: [
          {
            period: { w: QUILT.wave * waves, h: QUILT.row * rows },
            count: { w: total.w / waves, h: total.h / rows },
            fine: QUILT.row / 2,
            res: 4,
            step: 0.15,
            relief: quilting(waves, rows),
          },
          base(0.5, 0.35),
        ],
        yarn: 0.5,
        slub: 0.08,
        fibre: 0,
        relief: 0.8,
        gloss: 0.12,
      };
    }
  }
}

/** 周期境界の三角フィルタ。half は標本数 */
function blurAxis(src: Float32Array, w: number, h: number, half: number, vertical: boolean) {
  if (half <= 1) return src;
  const n = vertical ? h : w;
  const stride = vertical ? w : 1;
  const next = vertical ? 1 : w;
  const r = Math.min(n * 4, Math.ceil(half));
  // 周期より広いときも同じ標本へ重みを畳み込み、計算量を n 以下にする
  const kernel = new Float32Array(Math.min(n, 2 * r + 1));
  const from = kernel.length === n ? 0 : -r;
  let total = 0;
  for (let k = -r; k <= r; k++) total += Math.max(0, 1 - Math.abs(k) / half);
  for (let k = -r; k <= r; k++) {
    kernel[mod(k - from, kernel.length)] += Math.max(0, 1 - Math.abs(k) / half) / total;
  }
  const out = new Float32Array(src.length);
  for (let line = 0; line < src.length / n; line++) {
    const o = line * next;
    for (let p = 0; p < n; p++) {
      let sum = 0;
      let q = mod(p + from, n);
      for (let k = 0; k < kernel.length; k++) {
        sum += kernel[k] * src[o + q * stride];
        if (++q === n) q = 0;
      }
      out[o + p * stride] = sum;
    }
  }
  return out;
}
const blur = (src: Float32Array, w: number, h: number, x: number, y: number) =>
  blurAxis(blurAxis(src, w, h, x, false), w, h, y, true);

const unit = (v: [number, number, number]) => v.map((c) => c / Math.hypot(...v));
/** 左上からの光と、照りの出る向き */
const LIGHT = unit([-0.55, -0.65, 0.75]);
const HALF = unit([-0.35, -0.42, 1]);

export interface ShadedLayer {
  /** 標本数と、画像に入る周期の数 */
  w: number;
  h: number;
  count: Size;
  /** 1 周期の糸の本数 (yarn が 0 の編み地では使わない) */
  yarns: Size;
  /** 何割の強さで写るか */
  visible: number;
  /** 地の色に掛ける明暗 / 白く足す照り / 経糸の割合 */
  shade: Float32Array;
  gloss: Float32Array;
  over: Float32Array;
}

/** 1px の幅 (mm) */
export const pixelMm = (size: Size, tile: Size) => ({ w: tile.w / size.w, h: tile.h / size.h });
const fade = (l: ClothLayer, px: Size) => smooth(2.5, 4.5, l.fine / Math.max(px.w, px.h));

/** 生地らしさを決める層が何割の強さで写るか (0 = 画素が足りず写らない)。UI の案内用 */
export function clothVisibility(kind: ClothKind, size: Size, tile: Size, grid: number) {
  return fade(clothSpec(kind, tile, grid).layers[0], pixelMm(size, tile));
}

/** 1 周期ぶんの高さの標本。around は周り 1.7mm の平均の高さ */
function sampleLayer(l: ClothLayer, px: Size) {
  // 大きく引き伸ばす書き出しでは、標本の角が見えないよう細かくする
  const res = Math.min(Math.max(l.res * 1.5, 8), Math.max(l.res, 1.5 / Math.min(px.w, px.h)));
  const w = Math.max(16, Math.round(l.period.w * res));
  const h = Math.max(16, Math.round(l.period.h * res));
  const height = new Float32Array(w * h);
  const over = new Float32Array(w * h);
  const dye = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = l.relief(((x + 0.5) / w) * l.period.w, ((y + 0.5) / h) * l.period.h);
      height[y * w + x] = r[0];
      over[y * w + x] = r[1];
      dye[y * w + x] = r[2] ?? 0;
    }
  }
  const around = blur(height, w, h, 1.7 * res, 1.7 * res);
  const step = Math.max(1, Math.round(l.step * res));
  // 画素 1 つぶんの広さを標本数で表したもの。この幅で平均すると縮小しても粒が立たない
  const foot = { w: (px.w * w) / l.period.w, h: (px.h * h) / l.period.h };
  return { res, w, h, height, over, dye, around, step, foot };
}

/** 1 周期ぶんの陰影の表。画素の広さで平均してから引くので、縮小しても粒が立たない */
export function shadeLayers(spec: ClothSpec, size: Size, tile: Size): ShadedLayer[] {
  const px = pixelMm(size, tile);
  const out: ShadedLayer[] = [];
  for (const l of spec.layers) {
    const visible = fade(l, px);
    if (visible === 0) continue;
    const { res, w, h, height, over, dye, around, step: d, foot } = sampleLayer(l, px);
    const k = (spec.relief * res) / (2 * d);
    const shade = new Float32Array(w * h);
    const gloss = new Float32Array(w * h);
    let meanS = 0;
    let meanG = 0;
    for (let y = 0; y < h; y++) {
      const up = mod(y - d, h) * w;
      const down = mod(y + d, h) * w;
      for (let x = 0; x < w; x++) {
        const o = y * w + x;
        const gx = (height[y * w + mod(x + d, w)] - height[y * w + mod(x - d, w)]) * k;
        const gy = (height[down + x] - height[up + x]) * k;
        const n = Math.sqrt(gx * gx + gy * gy + 1);
        const lit = (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / (n * LIGHT[2]);
        // 周りより低い糸の間は光が届かず暗い
        const open = Math.min(0.5, Math.max(-0.5, height[o] - around[o]));
        shade[o] = 0.75 * lit + 0.42 * open + dye[o];
        gloss[o] = Math.max(0, (-gx * HALF[0] - gy * HALF[1] + HALF[2]) / n) ** 24;
        meanS += shade[o] / (w * h);
        meanG += gloss[o] / (w * h);
      }
    }
    for (let o = 0; o < shade.length; o++) {
      shade[o] = (shade[o] - meanS) * visible;
      gloss[o] = (gloss[o] - meanG) * visible * spec.gloss * 204;
    }
    out.push({
      w,
      h,
      count: l.count,
      yarns: {
        w: Math.round(l.period.w / spec.yarn),
        h: Math.round(l.period.h / spec.yarn),
      },
      visible,
      shade: blur(shade, w, h, foot.w, foot.h),
      gloss: blur(gloss, w, h, foot.w, foot.h),
      over: blur(over, w, h, foot.w, foot.h),
    });
  }
  return out;
}

export interface ReliefLayer {
  /** 標本数と、画像に入る周期の数 */
  w: number;
  h: number;
  count: Size;
  /** 右と下へ進んだときの高さの傾き (mm / mm) */
  slopeX: Float32Array;
  slopeY: Float32Array;
  /** 周りより何 mm 高いか */
  open: Float32Array;
}

/** 1 周期ぶんの凹凸の表。陰影 (shadeLayers) と同じ高さを、光を当てずに傾きのまま返す */
export function reliefLayers(spec: ClothSpec, size: Size, tile: Size): ReliefLayer[] {
  const px = pixelMm(size, tile);
  const out: ReliefLayer[] = [];
  for (const l of spec.layers) {
    const visible = fade(l, px);
    if (visible === 0) continue;
    const { w, h, height, around, step: d, foot } = sampleLayer(l, px);
    // 周期の数を丸めた分だけ、画像の中の 1 周期は定義より伸び縮みしている
    const kx = (visible * w * l.count.w) / (2 * d * tile.w);
    const ky = (visible * h * l.count.h) / (2 * d * tile.h);
    const slopeX = new Float32Array(w * h);
    const slopeY = new Float32Array(w * h);
    const open = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const up = mod(y - d, h) * w;
      const down = mod(y + d, h) * w;
      for (let x = 0; x < w; x++) {
        const o = y * w + x;
        slopeX[o] = (height[y * w + mod(x + d, w)] - height[y * w + mod(x - d, w)]) * kx;
        slopeY[o] = (height[down + x] - height[up + x]) * ky;
        open[o] = (height[o] - around[o]) * visible;
      }
    }
    const average = (v: Float32Array) => blur(v, w, h, foot.w, foot.h);
    out.push({
      w,
      h,
      count: l.count,
      slopeX: average(slopeX),
      slopeY: average(slopeY),
      open: average(open),
    });
  }
  return out;
}

/** 3D 用の法線マップ 1 枚の大きさ (mm)。どの層も整数回で収まり、上下左右でつながる */
export function clothMapMm(kind: ClothKind, grid: number): Size {
  if (kind === "quilt") return { w: QUILT.wave * 2, h: QUILT.row * 2 };
  const side = kind === "ripstop" ? grid * repeats(60, grid) : 60;
  return { w: side, h: side };
}

/** 3D 用の法線マップ (RGBA)。向きは three.js の接空間 (画像の上が +Y) */
export function clothNormalMap(kind: ClothKind, grid: number, size: number) {
  const mm = clothMapMm(kind, grid);
  const height = new Float32Array(size * size);
  for (const l of clothSpec(kind, mm, grid).layers) {
    for (let y = 0; y < size; y++) {
      const v = mod(((y + 0.5) / size) * l.count.h, 1) * l.period.h;
      for (let x = 0; x < size; x++) {
        height[y * size + x] += l.relief(mod(((x + 0.5) / size) * l.count.w, 1) * l.period.w, v)[0];
      }
    }
  }
  const out = new Uint8ClampedArray(size * size * 4);
  const [kx, ky] = [size / mm.w / 2, size / mm.h / 2];
  for (let y = 0; y < size; y++) {
    const up = mod(y - 1, size) * size;
    const down = mod(y + 1, size) * size;
    for (let x = 0; x < size; x++) {
      const gx = (height[y * size + mod(x + 1, size)] - height[y * size + mod(x - 1, size)]) * kx;
      const gy = (height[down + x] - height[up + x]) * ky;
      const n = Math.sqrt(gx * gx + gy * gy + 1);
      const o = (y * size + x) * 4;
      out[o] = (-gx / n) * 127.5 + 127.5;
      out[o + 1] = (gy / n) * 127.5 + 127.5;
      out[o + 2] = 127.5 / n + 127.5;
      out[o + 3] = 255;
    }
  }
  return out;
}
