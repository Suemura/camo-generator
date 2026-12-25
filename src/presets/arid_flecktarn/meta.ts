import type { PresetMeta } from "@/data/presets-meta";

export default {
  // Mil-Tec の商用製品で軍の制式採用はない。country は製造元のドイツ
  label: { ja: "Arid フレックターン風 (商用)", en: "Arid Flecktarn-inspired (commercial)" },
  note: {
    ja: "2013〜 5 色。MultiCam 寄りの配色",
    en: "2013– 5 colors. MultiCam-leaning colorway",
  },
  country: "de",
  group: "desert",
  env: ["arid", "transitional"],
  era: "2010s",
  svg: false,
} satisfies PresetMeta;
