import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "南アフリカ警察 2nd パターン風",
    en: "South African Police 2nd Pattern-inspired (1973)",
  },
  note: {
    ja: "1973 年〜 3 色 + 重なりの 1 色。淡いカーキの地に、角の尖った赤茶の破片と、先が線にほどける緑の葉の束",
    en: "1973– 3 colors plus one overlap color. Sharp-cornered russet shards and sheaves of green leaves fraying into fine lines on pale khaki",
  },
  country: "za",
  group: "stroke",
  env: ["arid", "transitional"],
  era: "1970s",
  svg: false,
  colorNames: { ダークオリーブブラウン: "Dark Olive Brown" },
} satisfies PresetMeta;
