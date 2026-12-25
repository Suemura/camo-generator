import type { PresetMeta } from "@/data/presets-meta";

export default {
  // ローデシア軍が 1965〜1980 に使用。現ジンバブエ国軍にも引き継がれたが、
  // country は制定した国 (ローデシア) の歴史的コードを採る
  label: { ja: "ローデシアン・ブラッシュストローク風", en: "Rhodesian Brushstroke-inspired" },
  note: {
    ja: "1960 年代〜 4 色。太い斜めの筆跡",
    en: "1960s– 4 colors. Broad diagonal brushstrokes",
  },
  country: "rh",
  group: "stroke",
  env: ["jungle", "transitional"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
