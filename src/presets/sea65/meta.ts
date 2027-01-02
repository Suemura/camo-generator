import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "SEA 迷彩風 (米空軍、ベトナム戦争)",
    en: "SEA Camouflage-inspired (USAF, Vietnam War)",
  },
  note: {
    ja: "1965〜 3 色。黄褐色と 2 つの緑が、機体の幅いっぱいの大きな面で並ぶ",
    en: "1965– 3 colors. Tan and two greens in areas as wide as the airframe",
  },
  country: "us",
  group: "woodland",
  env: ["jungle"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
