// アプリ状態と URL クエリの相互変換。URL が状態の正本 (docs/02-spec.md §2.6)。
import {
  CUSTOM_LIMITS,
  CUSTOM_SHAPE,
  type CustomShape,
  normalizeShape,
  PRESETS,
  type PresetColor,
  type PresetKey,
} from "@/core/camo.js";
import { PRESET_KEYS } from "@/data/presets-meta";

export type Unit = "px" | "mm" | "in";

export interface AppState {
  preset: PresetKey;
  seed: number;
  scale: number;
  /** null = プリセット既定色 */
  palette: string[] | null;
  /** 色数を減らして外れたスロットの色 (custom のみ)。戻したときに復元する。URL には出さない */
  spareColors: string[] | null;
  /** 出力サイズ。unit が px なら px、それ以外は物理寸法 */
  w: number;
  h: number;
  unit: Unit;
  dpi: number;
  tileable: boolean;
  /** 形のつまみ。preset が custom のときだけ意味を持ち、URL にも出す */
  shape: CustomShape;
}

export const LIMITS = {
  scale: { min: 0.4, max: 10, heavy: 4 },
  px: { min: 512, max: 8192 },
  dpi: { min: 36, max: 1200 },
  seed: { min: 0, max: 2 ** 31 - 1 },
};

export const DEFAULT_STATE: AppState = {
  preset: "woodland",
  seed: 1234,
  scale: 1,
  palette: null,
  spareColors: null,
  w: 1024,
  h: 1024,
  unit: "px",
  dpi: 300,
  tileable: true,
  shape: CUSTOM_SHAPE,
};

/** 形のつまみ → URL キー */
const SHAPE_KEY: Record<keyof typeof CUSTOM_LIMITS, string> = {
  colors: "n",
  size: "z",
  stretch: "x",
  edge: "e",
  detail: "v",
  ground: "g",
};
const SHAPE_KNOBS = Object.keys(SHAPE_KEY) as (keyof typeof SHAPE_KEY)[];

/** 使う色スロット。custom だけは色数が可変で、先頭から shape.colors 色を使う (shape を省くと全スロット) */
export function presetColors(s: { preset: PresetKey; shape?: CustomShape }): PresetColor[] {
  const { colors } = PRESETS[s.preset];
  return s.preset === "custom" ? colors.slice(0, s.shape?.colors) : colors;
}

export function defaultPalette(preset: PresetKey, shape?: CustomShape): string[] {
  return presetColors({ preset, shape }).map((c) => c.hex);
}

/** 色数の変更。変更済みの配色は残し、減らして外れた色は spareColors に退避する。足りない分は既定色 */
export function withColorCount(s: AppState, colors: number): Partial<AppState> {
  const shape = normalizeShape({ ...s.shape, colors });
  if (!s.palette) return { shape };
  const def = defaultPalette(s.preset, shape);
  const all = [...s.palette, ...(s.spareColors ?? [])];
  const spare = all.slice(def.length);
  return {
    shape,
    palette: def.map((hex, i) => all[i] ?? hex),
    spareColors: spare.length ? spare : null,
  };
}

export function effectivePalette(s: AppState): string[] {
  const def = defaultPalette(s.preset, s.shape);
  if (!s.palette || s.palette.length !== def.length) return def;
  return s.palette;
}

const HEX = /^[0-9a-f]{6}$/i;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function num(v: string | null, def: number, lo: number, hi: number, int = false): number {
  if (v == null) return def;
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return clamp(int ? Math.round(n) : n, lo, hi);
}

function parseShape(q: URLSearchParams): CustomShape {
  const raw: Partial<Record<keyof CustomShape, unknown>> = { form: q.get("f") };
  for (const k of SHAPE_KNOBS) {
    const v = q.get(SHAPE_KEY[k]);
    if (v?.trim()) raw[k] = Number(v);
  }
  return normalizeShape(raw);
}

/** URL クエリ → 状態。不正値は既定値にフォールバック。seed 未指定時は seedFallback (UI ではランダム) */
export function parseState(search: string, seedFallback = DEFAULT_STATE.seed): AppState {
  const q = new URLSearchParams(search);
  const p = q.get("p");
  const preset: PresetKey =
    p && (PRESET_KEYS as string[]).includes(p) ? (p as PresetKey) : DEFAULT_STATE.preset;
  const unitRaw = q.get("u");
  const unit: Unit = unitRaw === "mm" || unitRaw === "in" ? unitRaw : "px";
  const sizeLo = unit === "px" ? LIMITS.px.min : 1;
  const sizeHi = unit === "px" ? LIMITS.px.max : unit === "mm" ? 10000 : 400;
  const defW = unit === "px" ? DEFAULT_STATE.w : unit === "mm" ? 210 : 8.5;
  const defH = unit === "px" ? DEFAULT_STATE.h : unit === "mm" ? 297 : 11;
  const shape = preset === "custom" ? parseShape(q) : CUSTOM_SHAPE;
  let palette: string[] | null = null;
  const c = q.get("c");
  if (c) {
    const parts = c.split(",");
    if (
      parts.length === presetColors({ preset, shape }).length &&
      parts.every((x) => HEX.test(x))
    ) {
      palette = parts.map((x) => `#${x.toLowerCase()}`);
    }
  }
  return {
    preset,
    seed: num(q.get("s"), seedFallback, LIMITS.seed.min, LIMITS.seed.max, true),
    scale: num(q.get("k"), DEFAULT_STATE.scale, LIMITS.scale.min, LIMITS.scale.max),
    palette,
    spareColors: null,
    w: num(q.get("w"), defW, sizeLo, sizeHi, unit === "px"),
    h: num(q.get("h"), defH, sizeLo, sizeHi, unit === "px"),
    unit,
    dpi: num(q.get("d"), DEFAULT_STATE.dpi, LIMITS.dpi.min, LIMITS.dpi.max, true),
    tileable: q.get("t") !== "0",
    shape,
  };
}

/** 状態 → URL クエリ。既定値は省略して短く保つ */
export function serializeState(s: AppState): string {
  const q = new URLSearchParams();
  if (s.preset !== DEFAULT_STATE.preset) q.set("p", s.preset);
  q.set("s", String(s.seed)); // シードは既定がランダムなので常に書く
  if (s.scale !== DEFAULT_STATE.scale) q.set("k", String(+s.scale.toFixed(2)));
  if (s.preset === "custom") {
    if (s.shape.form !== CUSTOM_SHAPE.form) q.set("f", s.shape.form);
    for (const k of SHAPE_KNOBS)
      if (s.shape[k] !== CUSTOM_SHAPE[k]) q.set(SHAPE_KEY[k], String(s.shape[k]));
  }
  if (s.palette) {
    const def = defaultPalette(s.preset, s.shape);
    if (s.palette.some((c, i) => c.toLowerCase() !== def[i].toLowerCase())) {
      q.set("c", s.palette.map((c) => c.slice(1).toLowerCase()).join(","));
    }
  }
  if (s.unit !== "px") q.set("u", s.unit);
  const defW = s.unit === "px" ? DEFAULT_STATE.w : s.unit === "mm" ? 210 : 8.5;
  const defH = s.unit === "px" ? DEFAULT_STATE.h : s.unit === "mm" ? 297 : 11;
  if (s.w !== defW) q.set("w", String(s.w));
  if (s.h !== defH) q.set("h", String(s.h));
  if (s.unit !== "px" && s.dpi !== DEFAULT_STATE.dpi) q.set("d", String(s.dpi));
  if (!s.tileable) q.set("t", "0");
  const str = q.toString();
  return str ? `?${str}` : "";
}
