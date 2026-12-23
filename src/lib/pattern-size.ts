// 模様の実寸: 「実物大」のとき、出力の物理寸法と校正値から模様スケールを決める。
//
// 生成コアでの大きさの決まり方は 2 通りある (px 幅 w、模様スケール scale):
//  - 成長系 (growth) 以外: 模様の寸法 (px) は w / scale に比例し、高さには依らない。
//    → 物理幅 ÷ 校正幅がそのまま scale になる
//  - 成長系: セルの大きさは w だけで決まり、scale は「塊が何セルか」しか変えない。塊はキャンバスのセル総数に
//    比例するので縦横比でも変わる。scale だけでは実寸にできないため、セル数を物理寸法から決め、
//    塊のセル数が基準 (512px 四方・scale 1.0) と同じになる scale を求める
// どちらも出力 px や DPI を使わないので、DPI を変えても模様の mm 寸法は変わらない。
// 模様そのものまで同じになるのは成長系だけで、ほかの手法は出力 px が変わると斑の配置が変わることがある。
import { PRESETS } from "@/core/camo.js";
import { PATTERN_CALIBRATION } from "@/data/pattern-calibration";
import type { GenerateRequest } from "./generate";
import { tileSizeMm } from "./preview3d-math";
import { type AppState, LIMITS, realSizeActive } from "./state";

export type PatternSize = Pick<GenerateRequest, "scale" | "cells">;

export interface RealSize extends PatternSize {
  /** 出力での模様の大きさ ÷ 実物の大きさ。scale が範囲に収まれば 1 */
  ratio: number;
  /** 成長系だけ: 出力と実物の 1 セルの幅 (mm)。セル数を整数に丸めるぶん、わずかに違う */
  cell?: { mm: number; realMm: number };
}

/** 実物大にするための模様スケール。実物大が無効なら null */
export function realSize(s: AppState): RealSize | null {
  const cal = PATTERN_CALIBRATION[s.preset];
  if (!cal || !realSizeActive(s)) return null;
  const mm = tileSizeMm(s);
  const P = PRESETS[s.preset];
  const growth = P.kind === "growth";
  const ideal = (growth ? Math.sqrt(mm.w * mm.h) : mm.w) / cal.baseWidthMm;
  const scale = Math.min(LIMITS.scale.max, Math.max(LIMITS.scale.min, ideal));
  const ratio = ideal / scale;
  if (!growth) return { scale, ratio };

  const baseCells = 512 / ((P.cell as number | undefined) ?? 4);
  const realMm = cal.baseWidthMm / baseCells;
  const gw = Math.max(1, Math.round(mm.w / (realMm * ratio)));
  const gh = Math.max(1, Math.round(mm.h / (realMm * ratio)));
  return {
    scale: Math.sqrt(gw * gh) / baseCells,
    cells: { gw, gh },
    ratio,
    cell: { mm: mm.w / gw, realMm },
  };
}

/**
 * 生成の重い模様スケールか。実物大の成長系は 1 セル = 1px で作るので、スケールが大きくても軽い
 */
function heavyScale(s: AppState): boolean {
  const { scale, cells } = patternSize(s);
  return !cells && scale >= LIMITS.scale.heavy;
}

/** 実物大にすると重いスケールになるか */
export function realSizeHeavy(s: AppState): boolean {
  return realSizeActive(s) && heavyScale(s);
}

/** 実物大の計算で重いスケールへ入る変更か。既に重いスケールで使っている間は確認し直さない */
export function needsHeavyConfirm(prev: AppState, next: AppState): boolean {
  return realSizeHeavy(next) && !heavyScale(prev);
}

/** 生成に渡す模様の大きさ。実物大でなければ、利用者が決めた模様スケールをそのまま使う */
export function patternSize(s: AppState): PatternSize {
  const r = realSize(s);
  if (!r) return { scale: s.scale };
  return r.cells ? { scale: r.scale, cells: r.cells } : { scale: r.scale };
}
