import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "BME 風 (フランス)", en: "BME-inspired (France)" },
  note: {
    ja: "2020 年代。濃淡のあるベージュの地に、横へ流れる青緑・茶・白の塊と細い枝。小さな三角片が混じる",
    en: "2020s. Blue-green, brown and white shapes and thin branches flow sideways over shaded beige, with small triangles",
  },
  country: "fr",
  group: "other",
  env: ["transitional", "forest", "arid", "urban"],
  era: "2020s",
  svg: false,
} satisfies PresetMeta;
