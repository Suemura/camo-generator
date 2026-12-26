import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "海軍陸戦隊 デジタル虎斑風 (台湾)",
    en: "ROC Marine Corps Digital Tiger-inspired (Taiwan)",
  },
  note: {
    ja: "2017〜 4 色。緑・紫灰・焦げ茶が入り組む暗い面に、明るい細線が階段状に折れながら横へ走る",
    en: "2017– 4 colors. Thin, light, stepped lines run sideways across dark areas of green, purplish grey and brown",
  },
  country: "tw",
  group: "digital",
  env: ["marine", "jungle"],
  era: "2010s",
  svg: true,
  colorNames: { クリーム: "Cream", ダークパープルグレー: "Dark Purple Grey" },
} satisfies PresetMeta;
