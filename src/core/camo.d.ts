// prototype 由来の生成コア (camo.js) の型定義。実装は JS のまま (browser/Node 共用・依存ゼロを維持)。
export type PresetKey =
  | "woodland"
  | "cce"
  | "erdl"
  | "erdl_highland"
  | "vegetato"
  | "marpat"
  | "marpat_desert"
  | "aor1"
  | "aor2"
  | "ucp"
  | "cadpat"
  | "pla07"
  | "pla07_ocean"
  | "emr"
  | "nwu1"
  | "dcu"
  | "dbdu"
  | "jgsdf2"
  | "frogskin"
  | "frogskin_beach"
  | "dpm"
  | "ddpm"
  | "auscam"
  | "tigerstripe"
  | "brushstroke"
  | "lizard"
  | "berezka"
  | "splinter"
  | "strichtarn"
  | "desert_night"
  | "flecktarn"
  | "wuestentarn"
  | "tibetarn"
  | "arid_flecktarn"
  | "m84"
  | "m01dk"
  | "t99dk"
  | "flectar_d"
  | "schneetarn"
  | "m84urban"
  | "m05"
  | "m05_snow"
  | "multicam"
  | "ocp"
  | "custom";
export interface PresetColor { name: string; hex: string; }
export interface Preset {
  name: string;
  kind: "quilt" | "growth" | "spots" | "splinter" | "rain" | "grid" | "layered" | "custom";
  ref?: string;
  colors: PresetColor[];
  [k: string]: unknown;
}
export type CustomForm = "organic" | "angular" | "digital";
/** オリジナル迷彩の形のつまみ。colors と stretch 以外は 0..100 (範囲は CUSTOM_LIMITS) */
export interface CustomShape {
  form: CustomForm;
  /** 使う色数 (PRESETS.custom.colors の先頭から) */
  colors: number;
  /** 塊の大きさ。模様スケールと違い、縁の荒れ・小斑・セルの寸法は変わらない */
  size: number;
  /** 正 = 横長、負 = 縦長。50 ごとに縦横比が 2 倍 */
  stretch: number;
  /** 輪郭の荒さ (丸い: 縁の揺れ、角張った: 破片の細かさ、デジタル: 境界のほどけ) */
  edge: number;
  /** 小さな斑の量 */
  detail: number;
  /** 地色の割合 */
  ground: number;
}
export const CUSTOM_FORMS: readonly CustomForm[];
export const CUSTOM_LIMITS: Record<Exclude<keyof CustomShape, "form">, [number, number]>;
export const CUSTOM_SHAPE: CustomShape;
/** 不正・範囲外の値を安全な値に丸める */
export function normalizeShape(raw?: Partial<Record<keyof CustomShape, unknown>>): CustomShape;
export interface GenerateOptions {
  /** オリジナル迷彩 (key "custom") の形。他のプリセットでは無視 */
  shape?: CustomShape;
  /** true (既定): 上下左右に並べても継ぎ目が出ないトーラス生成。false: フェーズ1 と同じ非タイル生成 */
  tileable?: boolean;
  /** 進捗 0..1 (単調増加、最後に 1) */
  progress?: (fraction: number) => void;
  /** 多段解像度の基準長辺 (既定 1024)。これを超える出力は縮小生成 → 拡大 → 実寸で後処理 */
  baseMax?: number;
}
export interface GenResult {
  w: number;
  h: number;
  /**
   * 色インデックス。形状と色を分離するための正本。0..n-1 (n = colors.length) は色そのもの。
   * kind: "layered" だけは n 以上も使い、2 色の中間を表す (blendIndex、復号は toRGBA)
   */
  index: Uint8Array;
  /** セルグリッド系 (クラスタ成長 / 格子 / オリジナルのデジタル) のみ: セルグリッド (SVG 出力用) */
  grid?: { gw: number; gh: number; cellPx: number; cellColor: Uint8Array };
}
export const PRESETS: Record<PresetKey, Preset>;
/** AOR1/AOR2 実物マップの登録 (digsrc.js を動的 import して渡す)。クイルト系 generate() の前に必要 */
export function registerSources(mod: {
  AOR1_SRC_W?: number; AOR1_SRC_H?: number; AOR1_SRC_RLE?: string;
  AOR2_SRC_W?: number; AOR2_SRC_H?: number; AOR2_SRC_RLE?: string;
}): void;
export function hasSources(key: PresetKey): boolean;
export function generate(key: PresetKey, w: number, h: number, seed: number, scale: number, opt?: GenerateOptions): GenResult;
/** 斑点配置エンジン本体。テストで P.dots など単一の knob を外した出力と比較する用途に公開している */
export function genSpots(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
/** 2 色 lo < hi の中間を表す index (step 1..11、大きいほど hi 寄り)。n = 色数 (7 以下) */
export function blendIndex(n: number, lo: number, hi: number, step: number): number;
export function toRGBA(res: GenResult, palette: string[]): Uint8ClampedArray<ArrayBuffer>;
export function hexToRgb(hex: string): [number, number, number];
export function hash2(ix: number, iy: number, seed: number): number;
export function mulberry32(seed: number): () => number;
