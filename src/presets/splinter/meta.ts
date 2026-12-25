import type { PresetMeta } from "@/data/presets-meta";

export default {
  // スプリンター系の始祖。制定は 1931 年 (Splittermuster 31)、雨線は 1938 年以降の版
  label: { ja: "スプリンター風 (Splittertarn)", en: "Splinter-inspired (Splittertarn)" },
  note: {
    ja: "1931〜 3 色。直線多角形 + 雨線",
    en: "1931– 3 colors. Straight-edged polygons + rain strokes",
  },
  country: "de",
  group: "geometric",
  env: ["forest", "transitional"],
  era: "1930s",
  svg: false,
} satisfies PresetMeta;
