import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "カザフアリッドデジタル迷彩風 (カザフスタン)",
    en: "Kazakh Arid Digital-inspired (Kazakhstan)",
  },
  note: {
    ja: "2008〜 3 色。灰・くすんだ緑・淡いタンの細かい角片が横に流れる",
    en: "2008– 3 colors. Fine pixels of grey, dull green and pale tan in horizontal drifts",
  },
  country: "kz",
  group: "digital",
  env: ["arid", "urban"],
  era: "2000s",
  svg: false,
  colorNames: { グレータン: "Grey Tan" },
} satisfies PresetMeta;
