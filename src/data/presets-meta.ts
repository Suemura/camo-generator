// プリセットの表示メタの型と、絞り込みの軸。各プリセットの値は src/presets/<key>/meta.ts、生成パラメータは同じ場所の preset.js。
// 名称は「〜風」表記 (MARPAT 等は商標。公式図案の複製ではない)。
// 実物リファレンス画像はアプリに同梱しない (refs/ に開発時専用で置く。refs/README.md)。
// 選択 UI (PresetPickerDrawer) は 4 軸のタグ (系統 group / 使用環境 env / 国 country / 年代 era) で絞り込む。

import type { PresetKey } from "@/core/camo.js";
import type { L10n } from "@/i18n/types";
import { PRESET_META } from "@/presets/generated/meta";

export { PRESET_META };

/** 図案の系統 (生成手法・見た目の大分類)。表示順は PRESET_GROUPS */
export type PresetGroup = "woodland" | "desert" | "digital" | "stroke" | "geometric" | "other";

export const PRESET_GROUPS: { key: PresetGroup; label: L10n }[] = [
  { key: "woodland", label: { ja: "ウッドランド系", en: "Woodland" } },
  { key: "desert", label: { ja: "デザート系", en: "Desert" } },
  { key: "digital", label: { ja: "デジタル系", en: "Digital" } },
  { key: "stroke", label: { ja: "ストローク系", en: "Stroke" } },
  { key: "geometric", label: { ja: "幾何 / 直線系", en: "Geometric / linear" } },
  { key: "other", label: { ja: "その他", en: "Other" } },
];

/** 想定する使用環境。実物が配備された地域・地形から付ける (色味の印象ではなく運用実態) */
export type PresetEnv = "forest" | "jungle" | "arid" | "urban" | "marine" | "snow" | "transitional";

export const ENV_LABEL: Record<PresetEnv, L10n> = {
  forest: { ja: "森林 / 温帯林", en: "Forest / temperate woodland" },
  jungle: { ja: "ジャングル", en: "Jungle" },
  arid: { ja: "砂漠 / 乾燥地", en: "Desert / arid" },
  urban: { ja: "市街地", en: "Urban" },
  marine: { ja: "海上 / 沿岸", en: "Maritime / coastal" },
  snow: { ja: "雪上 / 寒冷地", en: "Snow / arctic" },
  transitional: { ja: "汎用 / 移行帯", en: "Universal / transitional" },
};
/** 入口の絞り込みに 1 行で並べる短い名前 */
export const ENV_SHORT: Record<PresetEnv, L10n> = {
  forest: { ja: "森林", en: "Forest" },
  jungle: { ja: "ジャングル", en: "Jungle" },
  arid: { ja: "砂漠", en: "Desert" },
  urban: { ja: "市街地", en: "Urban" },
  marine: { ja: "海", en: "Sea" },
  snow: { ja: "雪", en: "Snow" },
  transitional: { ja: "汎用", en: "Universal" },
};
export const ALL_ENVS = Object.keys(ENV_LABEL) as PresetEnv[];

/** 制式採用年代 (10 年刻み)。note 冒頭の年代表記と一致させる */
export type PresetEra =
  | "1910s"
  | "1920s"
  | "1930s"
  | "1940s"
  | "1950s"
  | "1960s"
  | "1970s"
  | "1980s"
  | "1990s"
  | "2000s"
  | "2010s"
  | "2020s";

export const ERA_LABEL: Record<PresetEra, L10n> = {
  "1910s": { ja: "1910 年代", en: "1910s" },
  "1920s": { ja: "1920 年代", en: "1920s" },
  "1930s": { ja: "1930 年代", en: "1930s" },
  "1940s": { ja: "1940 年代", en: "1940s" },
  "1950s": { ja: "1950 年代", en: "1950s" },
  "1960s": { ja: "1960 年代", en: "1960s" },
  "1970s": { ja: "1970 年代", en: "1970s" },
  "1980s": { ja: "1980 年代", en: "1980s" },
  "1990s": { ja: "1990 年代", en: "1990s" },
  "2000s": { ja: "2000 年代", en: "2000s" },
  "2010s": { ja: "2010 年代", en: "2010s" },
  "2020s": { ja: "2020 年代", en: "2020s" },
};
export const ALL_ERAS = Object.keys(ERA_LABEL) as PresetEra[];

export interface PresetMeta {
  /** UI 表示名 (ja は「〜風」、en は "-inspired") */
  label: L10n;
  /** 補足 (年代・色数・形状) */
  note: L10n;
  /** 由来国。COUNTRY_LABEL のキー */
  country: string;
  /** 選択 UI のグループ (系統軸) */
  group: PresetGroup;
  /** 使用環境 (1 件以上) */
  env: PresetEnv[];
  /** 制式採用年代 */
  era: PresetEra;
  /** SVG 出力可否 (セルグリッド系のみ) */
  svg: boolean;
  /** 図案データの元画像が帰属表示を求める柄の、公開時に添える出典。書き出し欄でコピーできる (CC BY / OGL) */
  credit?: string;
  /** preset.js で新しく使った色役割名の英語名 (ja → en)。src/i18n/color-roles.ts にある名前は書かない */
  colorNames?: Record<string, string>;
}

export const PRESET_KEYS = Object.keys(PRESET_META) as PresetKey[];

/** 実際に使われている国コード (PRESET_GROUPS と同じくタグ軸の並び順に使う) */
export const ALL_PRESET_COUNTRIES = Array.from(
  new Set(PRESET_KEYS.map((k) => PRESET_META[k].country)),
);

/** 国コードの表示名 (未知のコードはそのまま返す) */
