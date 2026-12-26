import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "韓国海兵隊 タートルシェル風",
    en: "ROK Marine Corps Turtle Shell-inspired",
  },
  note: {
    ja: "1970 年代後半〜 (年は資料により異なる) 4 色。大きな面を斜めの黒い帯が区切る",
    en: "1970s– (sources differ) 4 colors. Large plates divided by slanting black bands",
  },
  country: "kr",
  group: "geometric",
  env: ["forest", "marine", "transitional"],
  era: "1970s",
  svg: false,
  colorNames: { ブルーブラック: "Blue Black" },
} satisfies PresetMeta;
