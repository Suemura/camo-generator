import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "ABU 風 (デジタルタイガーストライプ)", en: "ABU-inspired (Digital Tiger Stripe)" },
  note: {
    ja: "空軍 2007〜 4 色。タイガーストライプをピクセルの階段で描く",
    en: "Air Force 2007– 4 colors. Tigerstripe redrawn in pixel steps",
  },
  country: "us",
  group: "digital",
  env: ["urban", "transitional"],
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
