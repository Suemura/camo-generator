// 実寸モード: 物理寸法 × DPI → px (docs/02-spec.md §3.2)

import type { L10n } from "@/i18n/types";
import { type AppState, LIMITS, type Unit } from "./state";

export function toPx(value: number, unit: Unit, dpi: number): number {
  if (unit === "px") return Math.round(value);
  if (unit === "mm") return Math.round((value / 25.4) * dpi);
  return Math.round(value * dpi);
}

export function outputPx(s: AppState): { w: number; h: number; over: boolean } {
  const w = toPx(s.w, s.unit, s.dpi);
  const h = toPx(s.h, s.unit, s.dpi);
  const over = Math.max(w, h) > LIMITS.px.max;
  return { w, h, over };
}

export function fromPx(px: number, unit: Unit, dpi: number): number {
  if (unit === "px") return px;
  if (unit === "mm") return +((px / dpi) * 25.4).toFixed(1);
  return +(px / dpi).toFixed(2);
}

/** 用紙・生地プリセット (mm) */
export const PAPER_PRESETS: { label: L10n; w: number; h: number }[] = [
  { label: { ja: "A4 (210×297)", en: "A4 (210×297)" }, w: 210, h: 297 },
  { label: { ja: "A3 (297×420)", en: "A3 (297×420)" }, w: 297, h: 420 },
  { label: { ja: "Letter (215.9×279.4)", en: "Letter (215.9×279.4)" }, w: 215.9, h: 279.4 },
  { label: { ja: "生地 1100mm 幅 × 1m", en: "Fabric 1100 mm wide × 1 m" }, w: 1100, h: 1000 },
  { label: { ja: "生地 1500mm 幅 × 1m", en: "Fabric 1500 mm wide × 1 m" }, w: 1500, h: 1000 },
];

export const PX_PRESETS = [512, 1024, 2048, 4096];

/** 壁紙プリセット (px)。スマートフォンは機種ごとに違うので、縦長で画素の多い機種に合わせる */
export const WALLPAPER_PRESETS: { label: L10n; w: number; h: number }[] = [
  { label: { ja: "スマホ", en: "Phone" }, w: 1440, h: 3200 },
  { label: { ja: "フル HD", en: "Full HD" }, w: 1920, h: 1080 },
  { label: { ja: "4K", en: "4K" }, w: 3840, h: 2160 },
];

/**
 * 使っている画面の実画素数。書き出せる範囲を外れるときは、縦横比を保って範囲に収める。
 * ブラウザを拡大表示していると dpr も増え、実際より大きい値になる (比率は変わらない)
 */
export function screenPx(css: { width: number; height: number }, dpr: number) {
  const { min, max } = LIMITS.px;
  const [w, h] = [css.width * dpr, css.height * dpr];
  const k = Math.min(Math.max(1, min / Math.min(w, h)), max / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
