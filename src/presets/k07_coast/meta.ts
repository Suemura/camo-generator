import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 採用年は不明。資料は 2007 年採用の元の K07 より後とだけ書くので、元の K07 と同じ年代に置く
  label: { ja: "K07 沿岸警備隊型風 (ベトナム)", en: "K07 Coast Guard-inspired (Vietnam)" },
  note: {
    ja: "2007 年以降 4 色。鮮やかな青と水色の、横長のウッドランド",
    en: "After 2007 4 colors. Wide woodland shapes in vivid blue and light blue",
  },
  country: "vn",
  group: "woodland",
  env: ["marine"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
