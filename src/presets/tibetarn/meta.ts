import type { PresetMeta } from "@/data/presets-meta";

// ---- フレックターン図案の配色替え (形状は flecktarn と共有) ----
export default {
  label: { ja: "Tibetarn 風 (中国 高原)", en: "Tibetarn-inspired (China, plateau)" },
  note: {
    ja: "2000 年代〜 5 色。独図案の高原配色",
    en: "2000s– 5 colors. Plateau colorway of the German pattern",
  },
  country: "cn",
  group: "desert",
  env: ["arid", "transitional"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
