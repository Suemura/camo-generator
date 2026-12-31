import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "国境警備隊 6 色デザート風 (サウジアラビア)",
    en: "Border Guard Six-Color Desert-inspired (Saudi Arabia)",
  },
  note: {
    ja: "1990 年代〜 5 色で再現。灰色を基調に、黒い縁の小石が群れて散る",
    en: "1990s– Rendered in 5 colors. Grey-dominant, with clusters of black-edged pebbles",
  },
  country: "sa",
  group: "desert",
  env: ["arid"],
  era: "1990s",
  svg: false,
  colorNames: { ピンクベージュ: "Pink Beige" },
} satisfies PresetMeta;
