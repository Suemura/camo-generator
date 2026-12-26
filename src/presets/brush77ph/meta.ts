import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "フィリピン 7 色ブラッシュストローク風",
    en: "Philippine 7-Color Brushstroke-inspired",
  },
  note: {
    ja: "1970 年代〜 7 色。藤色・オリーブ・緑の大きな面が斜めに重なり、端の掠れた茶色の筆跡と飛沫が載る",
    en: "1970s– 7 colors. Large diagonal areas of mauve, olive and green under frayed brown brush strokes and spatter",
  },
  country: "ph",
  group: "stroke",
  env: ["jungle"],
  era: "1970s",
  svg: false,
  colorNames: { モーブ: "Mauve", 重なりモーブ: "Overlap Mauve" },
} satisfies PresetMeta;
