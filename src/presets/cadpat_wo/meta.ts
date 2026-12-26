import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "CADPAT 風 (冬季)", en: "CADPAT-inspired (winter operations)" },
  note: {
    ja: "2 色。白地に、縦に長いグレーの塊と粒が離れて散るピクセル",
    en: "2 colors. Pixelated grey patches, taller than wide, and specks scattered over white",
  },
  country: "ca",
  group: "digital",
  env: ["snow"],
  // 登場年は不明。Camopedia が 2001 年の温帯林型の採用から間もなくとしているのに合わせた分類
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
