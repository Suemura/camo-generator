import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "TAZ 07 風 (スイス)", en: "TAZ 07-inspired (Switzerland)" },
  note: {
    ja: "2000 年代〜 4 色。TAZ 90 と同じ図案の乾燥地用配色。赤茶とモーブに淡い緑",
    en: "2000s– 4 colors. TAZ 90 recolored for arid regions in red-brown, mauve and pale green",
  },
  country: "ch",
  group: "desert",
  env: ["arid"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
