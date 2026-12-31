import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "サンドパターン迷彩風 (エジプト)", en: "Sand Pattern-inspired (Egypt)" },
  note: {
    ja: "1960 年代〜 2 色。黄褐色の地に、黒茶の塊が離れて散る",
    en: "1960s– 2 colors. Isolated black-brown blobs on tan",
  },
  country: "eg",
  group: "desert",
  env: ["arid"],
  era: "1960s",
  svg: false,
  colorNames: { ブラックブラウン: "Black Brown" },
} satisfies PresetMeta;
