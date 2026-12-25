import type { PresetMeta } from "@/data/presets-meta";

export default {
  // UCP は「都市・砂漠・森林のどこでも」を狙って灰緑に振った経緯があるので都市 + 汎用
  label: { ja: "UCP 風 (ACU)", en: "UCP-inspired (ACU)" },
  note: { ja: "陸軍 2004〜 3 色。ピクセル", en: "Army 2004– 3 colors. Pixels" },
  country: "us",
  group: "digital",
  env: ["urban", "transitional"],
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
