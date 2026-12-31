import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "イェフリチー迷彩風 (チェコスロバキア)",
    en: "Jehličí-inspired (Czechoslovakia, needles / clouds)",
  },
  note: {
    ja: "1963〜 3 色。針のような縦線と、水染みのような濃淡",
    en: "1963– 3 colors. Needle-like dashes over a water-stain underprint",
  },
  country: "cs",
  group: "stroke",
  env: ["forest", "transitional"],
  era: "1960s",
  svg: false,
  colorNames: { ミッドグレーグリーン: "Mid Grey Green" },
} satisfies PresetMeta;
