// 2D プレビューで柄を並べる配置の計算 (DOM 非依存。Vitest で検証する)

export interface Size {
  w: number;
  h: number;
}
export interface TileGrid {
  cols: number;
  rows: number;
}
export const TILE_MAX = 50;
/** タイリングの設定。auto の間も、入れた枚数は欄に残しておく */
export interface TileSetting extends TileGrid {
  auto: boolean;
}
export const DEFAULT_TILES: TileSetting = { auto: true, cols: 3, rows: 2 };

/** 自動で並べるときの 1 枚の長辺 (CSS px)。狭い画面でも継ぎ目が縦横に見える大きさにする */
const autoEdge = (width: number) => (width < 700 ? 192 : 384);

/** 入力欄の文字列 → 枚数。枚数にならない間は null */
export function parseTileCount(s: string): number | null {
  const n = Number(s);
  return s.trim() && Number.isInteger(n) && n >= 1 && n <= TILE_MAX ? n : null;
}

/** 布の上に重なる操作部 (TopBar) を避ける余白 (CSS px)。段数は TopBar.module.scss の折り返しに合わせる */
export function sheetInset({ w, h }: Size, tiling: boolean) {
  // パネルを開いて低くなったときは避ける余地がない。豆粒にせず、操作部の後ろに置く
  if (h < 280) return { top: 8, side: 8, bottom: 8 };
  if (w < 700) return { top: tiling ? 116 : 68, side: 16, bottom: 16 };
  const rows = 1 + Number(w < 850) + Number(tiling && w < 1240);
  return { top: 32 + rows * 52, side: 32, bottom: 24 };
}

export interface TileLayout {
  /** 1 枚の大きさ (実画素の整数)。端数があると継ぎ目に筋が出る */
  tile: Size;
  /** 敷く範囲 (実画素) */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * area に tile (比率だけ使う) を並べる配置。grid があればその枚数がちょうど収まる大きさ、
 * null なら決まった大きさで画面を埋める。
 */
export function tileLayout(
  area: Size,
  tile: Size,
  grid: TileGrid | null,
  inset: { top: number; side: number; bottom: number },
  dpr: number,
): TileLayout {
  const px = (v: number) => Math.max(1, Math.floor(v));
  const W = Math.round(area.w * dpr);
  const H = Math.round(area.h * dpr);
  if (!grid) {
    const k = (autoEdge(area.w) * dpr) / Math.max(tile.w, tile.h);
    return { tile: { w: px(tile.w * k), h: px(tile.h * k) }, x: 0, y: 0, w: W, h: H };
  }
  const freeW = Math.max(1, W - inset.side * 2 * dpr);
  const freeH = Math.max(1, H - (inset.top + inset.bottom) * dpr);
  const k = Math.min(freeW / (tile.w * grid.cols), freeH / (tile.h * grid.rows));
  const one = { w: px(tile.w * k), h: px(tile.h * k) };
  const w = one.w * grid.cols;
  const h = one.h * grid.rows;
  return {
    tile: one,
    x: Math.round((W - w) / 2),
    y: Math.round(inset.top * dpr + (freeH - h) / 2),
    w,
    h,
  };
}
