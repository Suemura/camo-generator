// パレットライブラリ。規格名ベース、模型塗料品番は note のみ。出典は各エントリの source と docs/design/palette-library-sources.md。
import type { L10n, Lang } from "@/i18n/types";
import { PRESET_COLORS } from "@/presets/generated/colors";
import raw from "./palette-library.json";

export type Hue = "green" | "brown" | "tan" | "grey" | "blue" | "black" | "other";

export interface LibraryColor {
  id: string;
  name: string;
  std: string;
  code: string;
  hex: string;
  tags: { hue: Hue; use: string[]; country: string[] };
  note?: string;
  /** 日本語を含む name / std / code / note の英語版。日本語を含まないフィールドには付けない (tests/i18n-data.test.ts) */
  nameEn?: string;
  stdEn?: string;
  codeEn?: string;
  noteEn?: string;
  source?: string;
}

/** 表示用の name / std / code / note を言語で選ぶ。en 版が無いフィールドは元の値 (元が英語) */
export function libraryLabel(c: LibraryColor, lang: Lang) {
  const en = lang === "en";
  return {
    name: (en && c.nameEn) || c.name,
    std: (en && c.stdEn) || c.std,
    code: (en && c.codeEn) || c.code,
    note: en ? (c.noteEn ?? c.note) : c.note,
  };
}

/** src/presets/<key>/colors.json の形 */
export interface PresetColors {
  /** このプリセットの色に付ける用途タグと、その見出し。ほかで定義済みのタグだけなら空 */
  uses?: Record<string, L10n>;
  colors: LibraryColor[];
}

/** 共通の色 (規格色など) に、各プリセットの実測色を続けたもの。同じ hex は先にある色の名前で引かれる */
export const LIBRARY: LibraryColor[] = [
  ...(raw as LibraryColor[]),
  ...Object.values(PRESET_COLORS).flatMap((p) => p.colors),
];

export const HUE_LABEL: Record<Hue, L10n> = {
  green: { ja: "グリーン", en: "Green" },
  brown: { ja: "ブラウン", en: "Brown" },
  tan: { ja: "タン / サンド", en: "Tan / sand" },
  grey: { ja: "グレー", en: "Grey" },
  blue: { ja: "ブルー", en: "Blue" },
  black: { ja: "ブラック", en: "Black" },
  other: { ja: "その他", en: "Other" },
};

export { COUNTRY_LABEL } from "./countries";

/** 用途の見出し。プリセットの色だけに付くタグは、各プリセットの colors.json の uses に書く */
export const USE_LABEL: Record<string, L10n> = {
  ...Object.assign({}, ...Object.values(PRESET_COLORS).map((p) => p.uses)),
  tank: { ja: "戦車 / 車両", en: "Tanks / vehicles" },
  aircraft: { ja: "航空機", en: "Aircraft" },
  ship: { ja: "艦船", en: "Ships" },
  uniform: { ja: "被服 / 装具", en: "Uniforms / gear" },
  "camo-m81": { ja: "M81 ウッドランド", en: "M81 Woodland" },
  "camo-marpat": { ja: "MARPAT 系", en: "MARPAT family" },
  "camo-aor": { ja: "AOR 系", en: "AOR family" },
  "camo-ucp": { ja: "UCP", en: "UCP" },
  "camo-multicam": { ja: "MultiCam 系", en: "MultiCam family" },
  "camo-flecktarn": { ja: "フレックターン", en: "Flecktarn" },
  "camo-dpm": { ja: "DPM", en: "DPM" },
  "camo-3color-desert": { ja: "3 色デザート", en: "3-color desert" },
  "camo-jgsdf2": { ja: "陸自迷彩 2 型", en: "JGSDF Type 2" },
  "camo-auscam": { ja: "オーストラリア DPCU", en: "Australian DPCU" },
};

const uniq = (xs: string[]) => Array.from(new Set(xs));
export const ALL_COUNTRIES = uniq(LIBRARY.flatMap((c) => c.tags.country));
export const ALL_USES = uniq(LIBRARY.flatMap((c) => c.tags.use));

const BY_ID = new Map(LIBRARY.map((c) => [c.id, c]));
const BY_HEX = new Map<string, LibraryColor>();
for (const c of LIBRARY) if (!BY_HEX.has(c.hex.toLowerCase())) BY_HEX.set(c.hex.toLowerCase(), c);

export function libraryById(id: string | undefined): LibraryColor | undefined {
  return id ? BY_ID.get(id) : undefined;
}
/** hex から逆引き (同 hex が複数ある場合は最初の 1 件)。URL には hex しか無いので復元用 */
export function libraryByHex(hex: string): LibraryColor | undefined {
  return BY_HEX.get(hex.toLowerCase());
}
