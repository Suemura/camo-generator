import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "A-TACS AU 風 (米国・商用)", en: "A-TACS AU-inspired (US, commercial)" },
  note: {
    ja: "2009〜 9 色。ぎざついた小片の重なりで、砂色から焦げ茶までの濃淡を作る",
    en: "2009– 9 colors. Overlapping jagged flakes build up shading from sand to dark brown",
  },
  country: "us",
  group: "other",
  env: ["arid", "urban"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
