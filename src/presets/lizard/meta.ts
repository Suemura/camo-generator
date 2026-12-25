import type { PresetMeta } from "@/data/presets-meta";

export default {
  // タイガーストライプの原型。TAP47 として 1950 年代から 1980 年代まで使われた
  label: { ja: "リザード (TAP47) 風", en: "Lizard-inspired (TAP47)" },
  note: {
    ja: "1950 年代〜 4 色。水平寄りの筆跡",
    en: "1950s– 4 colors. Near-horizontal brushstrokes",
  },
  country: "fr",
  group: "stroke",
  env: ["forest", "transitional"],
  era: "1950s",
  svg: false,
} satisfies PresetMeta;
