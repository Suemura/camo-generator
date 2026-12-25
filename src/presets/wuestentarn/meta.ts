import type { PresetMeta } from "@/data/presets-meta";

export default {
  // Wikipedia が「しばしば誤ってトロペンターンと呼ばれる」と注記する 3 色版。
  // 参照スウォッチの版数 (3) に従い 3-Farben-Tarndruck として扱う
  label: { ja: "ヴュステンターン風 (3 色デザート)", en: "Wüstentarn-inspired (3-color desert)" },
  note: {
    ja: "1993〜 3 色。タン地にグリーンの塊とブラウンの斑",
    en: "1993– 3 colors. Green blobs and brown spots on a tan ground",
  },
  country: "de",
  group: "desert",
  env: ["arid"],
  era: "1990s",
  svg: false,
} satisfies PresetMeta;
