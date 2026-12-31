import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "デイファイター迷彩風 (英国、第二次大戦の戦闘機)",
    en: "Day Fighter Scheme-inspired (UK, WWII fighters)",
  },
  note: {
    ja: "1941〜 2 色。緑と青みの灰の広い帯が、曲がりながら機体を横切る",
    en: "1941– 2 colors. Wide green and blue-grey bands curve across the airframe",
  },
  country: "uk",
  group: "woodland",
  env: ["marine", "transitional"],
  era: "1940s",
  svg: false,
  colorNames: { オーシャングレー: "Ocean Grey" },
} satisfies PresetMeta;
