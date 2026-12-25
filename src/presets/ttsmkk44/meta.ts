import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "TTsMKK 風 (ソ連 1944)", en: "TTsMKK-inspired (USSR 1944)" },
  note: {
    ja: "1944 年〜 3 色。階段状の輪郭の塊が斜めに流れ、黄褐色の細い枝が残る",
    en: "1944– 3 colors. Stair-stepped shapes flow diagonally, leaving thin yellow-tan slivers",
  },
  country: "ru",
  // ベリョースカと同じく粗い版由来の階段で、デジタル迷彩ではない
  group: "other",
  env: ["forest"],
  era: "1940s",
  svg: true,
} satisfies PresetMeta;
