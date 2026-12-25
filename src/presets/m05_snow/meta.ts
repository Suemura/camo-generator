import type { PresetMeta } from "@/data/presets-meta";

export default {
  // M05 雪型。白地にダークグレー 1 版。参照の実測で 2 色 (Issue 記載の 3 色ではない)
  label: { ja: "M05 風 (フィンランド 雪型)", en: "M05-inspired (Finland, snow)" },
  note: {
    ja: "2005〜 2 色。白地の冬季迷彩、森林型と同じ点描",
    en: "2005– 2 colors. White-ground winter camo with the same stippling",
  },
  country: "fi",
  group: "other",
  env: ["snow"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
