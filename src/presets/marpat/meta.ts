import type { PresetMeta } from "@/data/presets-meta";

export default {
  // MARPAT の制式採用は 2002 年 (note の「4 色」は色数)
  label: { ja: "デジタル・ウッドランド風", en: "Digital Woodland-inspired" },
  note: { ja: "MARPAT 系 2002〜 4 色。ピクセル", en: "MARPAT family 2002– 4 colors. Pixels" },
  country: "us",
  group: "digital",
  env: ["forest"],
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
