import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "ローゼンジ風 (ドイツ、第一次大戦の航空機)",
    en: "Lozenge-inspired (Germany, WWI aircraft)",
  },
  note: {
    ja: "1910 年代後半 5 色と境目の暗線。横長の多角形を敷き詰めた、機体に張る布の柄",
    en: "Late 1910s 5 colors plus dark seams. Elongated polygons covering aircraft fabric",
  },
  country: "de",
  group: "geometric",
  env: ["transitional"],
  era: "1910s",
  svg: false,
  colorNames: { ピンク: "Pink", 境目の暗線: "Dark Seam" },
} satisfies PresetMeta;
