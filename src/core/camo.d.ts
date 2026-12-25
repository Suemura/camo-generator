// prototype 由来の生成コア (camo.js) の型定義。実装は JS のまま (browser/Node 共用・依存ゼロを維持)。
export type PresetKey =
  | "woodland"
  | "cce"
  | "erdl"
  | "erdl_highland"
  | "vegetato"
  | "wz93"
  | "marpat"
  | "marpat_desert"
  | "aor1"
  | "aor2"
  | "ucp"
  | "cadpat"
  | "pla07"
  | "pla07_ocean"
  | "pla07_arid"
  | "pla07_woodland"
  | "pla07_urban"
  | "emr"
  | "emr_desert"
  | "nwu1"
  | "mm14"
  | "rok_granite"
  | "dcu"
  | "dbdu"
  | "jgsdf2"
  | "frogskin"
  | "frogskin_beach"
  | "dpm"
  | "ddpm"
  | "auscam"
  | "taz83"
  | "tigerstripe"
  | "brushstroke"
  | "lizard"
  | "berezka"
  | "splinter"
  | "m90"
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
  | "mtp"
  | "telo_mimetico"
  | "jasdf_digital"
  | "erbsentarn57"
  | "m10rs"
  | "ttsmkk44"
  | "platanenmuster"
  | "erbsenmuster44"
  | "puma89"
  | "moro68"
  | "abu"
  | "soldier2000"
  | "sumpfmuster43"
  | "darah64"
  | "m98no"
  | "leibermuster45"
  | "jgsdf1"
  | "jigsaw56"
  | "flachentarn58"
  | "vsr93"
  | "nfp_green"
  | "nfp_navy"
  | "flora98"
  | "ttsko84"
  | "bme"
  | "m2015hu"
  | "mkk38"
  | "m89yu"
  | "mmdu02"
  | "vz95"
  | "vz60"
  | "m59es"
  | "xingkong21"
  | "mitchell53"
  | "m2008tr"
  | "wavepat"
  | "m64pt"
  | "taz90"
  | "taz07"
  | "mut16"
  | "dpdu"
  | "cadpat_ar"
  | "daguet"
  | "wineleaf53"
  | "jmsdf_digital"
  | "rmn_digital"
  | "pcg_blue"
  | "dpnu"
  | "pla99_navy"
  | "k17_navy"
  | "k17_coast"
  | "k07_coast"
  | "pla_ripple"
  | "pla_oceanic90"
  | "doreng_layar"
  | "mmpu"
  | "mm14_navy";
export interface PresetColor { name: string; hex: string; }
export interface Preset {
  name: string;
  kind: "quilt" | "growth" | "spots" | "splinter" | "shards" | "cells" | "rain" | "grid" | "worm" | "layered" | "vine" | "drip" | "mottle";
  ref?: string;
  colors: PresetColor[];
  [k: string]: unknown;
}
export interface GenerateOptions {
  /** true (既定): 上下左右に並べても継ぎ目が出ないトーラス生成。false: フェーズ1 と同じ非タイル生成 */
  tileable?: boolean;
  /** 進捗 0..1 (単調増加、最後に 1) */
  progress?: (fraction: number) => void;
  /** 多段解像度の基準長辺 (既定 1024)。これを超える出力は縮小生成 → 拡大 → 実寸で後処理 */
  baseMax?: number;
  /**
   * 絵を決める寸法。模様の数・配置・色の割り当てをこの寸法で決め、w×h には同じ絵を描く。
   * 省略時は w×h。w×h と同じ縦横比にする (違うと絵が伸びる)。クイルト系では baseMax より優先する
   */
  ref?: { w: number; h: number };
}
export interface GenResult {
  w: number;
  h: number;
  /**
   * 色インデックス。形状と色を分離するための正本。0..n-1 (n = colors.length) は色そのもの。
   * kind: "layered" (flat 指定を除く) だけは n 以上も使い、2 色の中間を表す (blendIndex、復号は toRGBA)
   */
  index: Uint8Array;
  /** セルグリッド系 (クラスタ成長 / 格子) のみ: セルグリッド (SVG 出力用) */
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
/** セル格子上のクイルト (P.cells) の横 gw / 縦 gh のセル数。テストでプレビューと書き出しの一致を確かめる */
export function cellGrid(w: number, h: number, scale: number, P: Preset): { gw: number; gh: number };
/** 斑点配置エンジン本体。テストで P.dots など単一の knob を外した出力と比較する用途に公開している */
export function genGrowth(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
export function genLayered(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
/** genLayered の saw の歯の長さ。テストで周期を確かめるために公開する */
export function sawTooth(
  len: [number, number],
  nx: number,
  ny: number,
  seed: number,
  wrap: boolean,
): (t: number, v: number) => number;
/** 成長系の層 flow が使う流れの角度の場 (セル座標 → ラジアン、右上がりが正)。gw×gh のトーラス上で連続 */
export function flowField(
  F: { angle?: number; sway?: number; waves?: number } | undefined,
  gw: number,
  gh: number,
  seed: number,
  scale: number,
): (x: number, y: number) => number;
/** 幾何分割の本体。stipple などの単一の knob を外した出力と比較するテスト用 */
export function genSplinter(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
export function genSpots(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
/** 滴る版の本体。テストで黒や歯を外した出力と比較する用途に公開している */
export function genDrip(w: number, h: number, seed: number, scale: number, P: Preset, opt?: GenerateOptions): GenResult;
/** 2 色 lo < hi の中間を表す index (step 1..11、大きいほど hi 寄り)。n = 色数 (7 以下) */
export function blendIndex(n: number, lo: number, hi: number, step: number): number;
export function toRGBA(res: GenResult, palette: string[]): Uint8ClampedArray<ArrayBuffer>;
export function hexToRgb(hex: string): [number, number, number];
export function hash2(ix: number, iy: number, seed: number): number;
export function mulberry32(seed: number): () => number;
/** 虫食い縞 (genWorm) の縞の本数。プレビューと書き出しで一致することをテストするために公開している */
export function wormGrid(w: number, h: number, scale: number, P: Preset): { nx: number; ny: number };
/** 破片図案 (genShards) のメッシュ。w×h のトーラスを nt 個の三角形で隙間なく覆う。角の番号は 3t+e */
export interface ShardMesh {
  nt: number;
  /** 角 a, b, c が作る三角形の符号付き面積 */
  triArea: (a: number, b: number, c: number) => number;
}
export function shardMesh(
  w: number,
  h: number,
  seed: number,
  scale: number,
  P: Preset,
  rng?: () => number,
): ShardMesh;
/** 鱗図案 (genCells) の点群と密度の場。W×H は 512px・scale 1.0 基準の単位で、画素数に依存しない */
export function cellSites(
  w: number,
  h: number,
  seed: number,
  scale: number,
  P: Preset,
): {
  W: number;
  H: number;
  sites: { x: number; y: number; r: number }[];
  /** 0 (最も細かい所) .. 1 (最も大きい所) */
  size: (x: number, y: number) => number;
};
export function rasterShards(
  mesh: ShardMesh,
  w: number,
  h: number,
  fill: (pixel: number, triangle: number) => void,
): void;
