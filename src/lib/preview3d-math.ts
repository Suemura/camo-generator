// 3D プレビューの純粋ロジック (three.js 非依存。Vitest で検証する)。
// シーンは mm 単位。全モデルの UV は「1.0 = 生地 1m」で作ってあり (tools/3d、球は実行時)、
// タイルの物理サイズだけでリピート数が決まる。実寸モードでは「この生地で仕立てたらこう見える」を再現する。
// 塗装する車両だけは生地の寸法に意味がないので、柄を拡大して貼る (patternScale)。
import type { AppState, Unit } from "./state";

export const MODELS_3D = [
  "mannequin",
  "vehicle",
  "backpack",
  "jacket",
  "helmet",
  "cloth",
  "sphere",
] as const;
export type Model3D = (typeof MODELS_3D)[number];

export const STAGES_3D = ["studio", "forest", "desert", "snow", "sea"] as const;
export type Stage3D = (typeof STAGES_3D)[number];

/** 球の直径 (mm)。歪みの確認用に残した基準形状。他のモデルの寸法は tools/3d が正本 */
export const SPHERE_D_MM = 300;
/** UV 1.0 が表す生地の長さ (mm) */
export const UV_UNIT_MM = 1000;
/** px モードには物理サイズが無いので、出力長辺を 300mm と仮定する (布の柄 1 リピート相当) */
export const PX_NOMINAL_LONG_MM = 300;
/** 布地 normal / roughness マップ 1 タイルの物理サイズ (織り目の粗さを実物相当にする) */
export const FABRIC_TILE_MM = 60;

const REPEAT_MIN = 0.05;
const REPEAT_MAX = 200;

export function toMm(value: number, unit: Unit, dpi: number): number {
  if (unit === "mm") return value;
  if (unit === "in") return value * 25.4;
  return (value / dpi) * 25.4;
}

/** 生成タイル 1 枚の物理サイズ (mm)。px モードは長辺 PX_NOMINAL_LONG_MM で比率維持 */
export function tileSizeMm(s: Pick<AppState, "w" | "h" | "unit" | "dpi">): {
  w: number;
  h: number;
} {
  if (s.unit === "px") {
    const k = PX_NOMINAL_LONG_MM / Math.max(s.w, s.h);
    return { w: s.w * k, h: s.h * k };
  }
  return { w: toMm(s.w, s.unit, s.dpi), h: toMm(s.h, s.unit, s.dpi) };
}

function safeRepeat(tileMm: number): number {
  const r = UV_UNIT_MM / tileMm;
  if (!Number.isFinite(r) || r <= 0) return 1;
  return Math.min(REPEAT_MAX, Math.max(REPEAT_MIN, r));
}

/**
 * 柄を実寸の何倍で貼るか。車両の迷彩は服の柄を刷るのではなく、離れて効く大きな斑を塗る。
 * 実寸のままだと 30cm の柄が車体に十数回並び、細かい地紋にしか見えない
 */
export function patternScale(model: Model3D): number {
  return model === "vehicle" ? 8 : 1;
}

/** 迷彩テクスチャのリピート数 (1m あたり)。tile は実寸で、patternScale の拡大は含まない */
export function textureRepeat(tile: { w: number; h: number }): { x: number; y: number } {
  return { x: safeRepeat(tile.w), y: safeRepeat(tile.h) };
}

/** 縫い目の溝として暗くする幅 (mm) と、縫い目の頂点色。頂点色は AO として濃く効くので、画面では値より暗い */
const SEAM_MM = 1.6;
const SEAM_SHADE = 0.45;

/**
 * 6 枚はぎの球 (直径 d mm、1 枚を seg×seg に分割)。UV は 1.0 = 生地 1m。
 * 緯度経度で 1 枚に開くと極で柄がつぶれ、1 周が柄の整数回にならないので継ぎ目もずれる。
 * 実物のボールと同じく平らな生地を縫い合わせた形にし、柄は縫い目でだけ切り替える。
 * 各面は中心からの弧の長さと向きを保って開く (中心から離れる向きの寸法は正確。それと直交する向きは端へ行くほど柄が縮むが、隅でも 2 割未満)。
 */
export function panelSphere(d: number, seg: number) {
  const r = d / 2;
  const q = Math.PI / 4;
  // 端のすぐ内側に 1 列足し、縫い目の影をその幅に収める
  const inner = q - SEAM_MM / r;
  const lines = [-q];
  for (let i = 0; i <= seg; i++) lines.push(inner * ((2 * i) / seg - 1));
  lines.push(q);
  const n = lines.length;
  // 面の法線・右・上と、生地の上での位置 (面の幅が単位)。展開図で隣り合う面どうしは縫い目の中央で柄がつながる
  const panels = [
    { z: [0, 0, 1], x: [1, 0, 0], y: [0, 1, 0], at: [0, 0] },
    { z: [1, 0, 0], x: [0, 0, -1], y: [0, 1, 0], at: [1, 0] },
    { z: [0, 0, -1], x: [-1, 0, 0], y: [0, 1, 0], at: [2, 0] },
    { z: [-1, 0, 0], x: [0, 0, 1], y: [0, 1, 0], at: [-1, 0] },
    { z: [0, 1, 0], x: [1, 0, 0], y: [0, 0, -1], at: [0, 1] },
    { z: [0, -1, 0], x: [1, 0, 0], y: [0, 0, 1], at: [0, -1] },
  ];
  const count = panels.length * n * n;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const color = new Uint8Array(count * 3);
  const index: number[] = [];
  let v = 0;
  for (const { z, x, y, at } of panels) {
    const base = v;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const tx = Math.tan(lines[i]);
        const ty = Math.tan(lines[j]);
        const flat = Math.hypot(tx, ty);
        const len = Math.hypot(1, flat);
        for (let k = 0; k < 3; k++) {
          const c = (z[k] + x[k] * tx + y[k] * ty) / len;
          normal[v * 3 + k] = c;
          position[v * 3 + k] = c * r;
        }
        const arc = flat > 0 ? Math.atan(flat) / flat : 1;
        uv[v * 2] = ((at[0] * 2 * q + tx * arc) * r) / UV_UNIT_MM;
        uv[v * 2 + 1] = ((at[1] * 2 * q + ty * arc) * r) / UV_UNIT_MM;
        const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
        color.fill(edge ? 255 * SEAM_SHADE : 255, v * 3, v * 3 + 3);
        if (i < n - 1 && j < n - 1) {
          const o = base + j * n + i;
          index.push(o, o + 1, o + n + 1, o, o + n + 1, o + n);
        }
        v++;
      }
    }
  }
  return { position, normal, uv, color, index };
}

/** 半径 r の球が縦横どちらにも収まるカメラ距離。縦長の画面では水平画角が効く */
export function fitDistance(r: number, fovDeg: number, aspect: number): number {
  const v = (fovDeg * Math.PI) / 360;
  const h = Math.atan(Math.tan(v) * (aspect > 0 ? aspect : 1));
  return r / Math.sin(Math.min(v, h));
}

/**
 * 縦横 2 倍に拡大し、斜めの段差だけ細かくする (Scale2x)。3D は寄って見るため。
 * 高解像度で生成し直すと配置まで変わる柄が多いので、2D と同じ形のまま輪郭を整える。
 * index は色番号なので値を混ぜず、隣の値を選ぶだけにする。端は反対側とつなげてタイルの継ぎ目を保つ。
 */
export function scale2x(src: { w: number; h: number; index: Uint8Array }) {
  const { w, h, index } = src;
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w;
    const down = ((y + 1) % h) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const e = index[row + x];
      const b = index[up + x];
      const d = index[row + ((x + w - 1) % w)];
      const f = index[row + ((x + 1) % w)];
      const n = index[down + x];
      const corner = b !== n && d !== f;
      const o = row * 4 + x * 2;
      out[o] = corner && d === b ? d : e;
      out[o + 1] = corner && b === f ? f : e;
      out[o + w * 2] = corner && d === n ? d : e;
      out[o + w * 2 + 1] = corner && n === f ? f : e;
    }
  }
  return { w: w * 2, h: h * 2, index: out };
}

/** 決定的な擬似乱数 (mulberry32)。しわ模様の描画用で、迷彩の生成には使わない */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** GLB を gzip で置いてあるモデル (容量が大きいもの)。読むときに展開する */
export const PACKED_MODELS: readonly Model3D[] = ["mannequin", "vehicle"];

/** 面ファスナーの画像 1 枚の物理サイズ (mm) */
export const LOOP_TILE_MM = 40;

/**
 * 面ファスナーのループ面 (法線マップと明暗、どちらも RGBA・上下左右でつながる)。
 * 実物は直径 1mm 強の細い糸の輪が向きもばらばらに重なる。無地の布に見えないよう、輪を 1 本ずつ描く。
 */
export function loopPileMaps(size: number, seed = 11) {
  const h = new Float32Array(size * size);
  const r = rng(seed);
  const px = size / LOOP_TILE_MM;
  const loops = Math.round(LOOP_TILE_MM * LOOP_TILE_MM * 2.6);
  for (let k = 0; k < loops; k++) {
    const cx = r() * size;
    const cy = r() * size;
    const turn = r() * Math.PI * 2;
    const a = (0.5 + r() * 0.45) * px;
    const b = a * (0.35 + r() * 0.5);
    const top = 0.35 + 0.65 * (k / loops); // 後から描く輪ほど上に重なる
    const from = r() * Math.PI * 2;
    const steps = Math.ceil(a * 6);
    for (let i = 0; i <= steps; i++) {
      const t = from + (i / steps) * Math.PI * 1.6;
      const u = Math.cos(t) * a;
      const v = Math.sin(t) * b;
      const x = cx + u * Math.cos(turn) - v * Math.sin(turn);
      const y = cy + u * Math.sin(turn) + v * Math.cos(turn);
      const lift = top * (0.6 + 0.4 * Math.sin((i / steps) * Math.PI));
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const q = Math.floor(y + dy + size) % size;
          const p = Math.floor(x + dx + size) % size;
          const z = lift * (dx || dy ? 0.72 : 1);
          if (z > h[q * size + p]) h[q * size + p] = z;
        }
      }
    }
  }
  const normal = new Uint8ClampedArray(size * size * 4);
  const shade = new Uint8ClampedArray(size * size * 4);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * 1.6;
      const ny = (at(x, y + 1) - at(x, y - 1)) * 1.6;
      const l = Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      normal[o] = (nx / l) * 127.5 + 127.5;
      normal[o + 1] = (ny / l) * 127.5 + 127.5;
      normal[o + 2] = (1 / l) * 127.5 + 127.5;
      // 糸の間は影になって暗い
      const s = 90 + 165 * Math.min(1, at(x, y) * 1.1);
      shade[o] = shade[o + 1] = shade[o + 2] = s;
      normal[o + 3] = shade[o + 3] = 255;
    }
  }
  return { normal, shade };
}

/**
 * 着古した綿布の細かい折れじわの法線マップ (RGBA、上下左右でつながる)。
 * 織り目は通常の距離では 1px 未満に潰れて見えないので、布らしさはこの数 mm〜数 cm の凹凸が担う。
 */
export function crumpleNormalMap(size: number, seed = 7): Uint8ClampedArray {
  const h = new Float32Array(size * size);
  const r = rng(seed);
  for (const [cells, amp] of [
    [5, 1],
    [11, 0.55],
    [23, 0.28],
  ]) {
    const g = Float32Array.from({ length: cells * cells }, () => r());
    const at = (x: number, y: number) => g[(y % cells) * cells + (x % cells)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const v = (y / size) * cells;
        const i = Math.floor(u);
        const j = Math.floor(v);
        const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
        const a = f(u - i);
        const b = f(v - j);
        const n =
          (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
          (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
        // 折り目 = 値が 0.5 を横切る所に立つ尾根。角は丸める
        const d = (n - 0.5) * 4;
        h[y * size + x] += amp / Math.sqrt(1 + d * d * 6) / cells;
      }
    }
  }
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = (dx: number, dy: number) =>
        h[((y + dy + size) % size) * size + ((x + dx + size) % size)];
      const nx = (at(-1, 0) - at(1, 0)) * size * 0.5;
      const ny = (at(0, 1) - at(0, -1)) * size * 0.5;
      const l = Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      out[o] = (nx / l) * 127.5 + 127.5;
      out[o + 1] = (ny / l) * 127.5 + 127.5;
      out[o + 2] = (1 / l) * 127.5 + 127.5;
      out[o + 3] = 255;
    }
  }
  return out;
}
