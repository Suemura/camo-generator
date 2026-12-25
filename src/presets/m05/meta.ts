import type { PresetMeta } from "@/data/presets-meta";

export default {
  // フィンランド国防軍 M05 森林型。六方格子のドットで描かれた点描様式の斑点図案
  label: { ja: "M05 風 (フィンランド 森林型)", en: "M05-inspired (Finland, woodland)" },
  note: {
    ja: "2005〜 4 色。六方格子ドットの点描輪郭",
    en: "2005– 4 colors. Stippled outlines of hex-grid dots",
  },
  country: "fi",
  group: "woodland",
  env: ["forest"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
