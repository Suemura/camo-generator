import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "ミアンダー迷彩風 (ドイツ、第二次大戦の戦闘機)",
    en: "Meander-inspired (Germany, WWII fighters)",
  },
  note: {
    ja: "1940 年代 2 色。暗い緑の地に、砂色の太い線がくねって走る",
    en: "1940s 2 colors. Thick sand lines wind across dark green",
  },
  country: "de",
  group: "stroke",
  env: ["arid", "transitional"],
  era: "1940s",
  svg: false,
} satisfies PresetMeta;
