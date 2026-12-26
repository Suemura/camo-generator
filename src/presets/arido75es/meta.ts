import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "アリド風 (スペイン 1975 年頃)", en: "Arido-inspired (Spain, c. 1975)" },
  note: {
    ja: "1970 年代半ば〜 9 色。砂色の地に黄色の飛沫と黄緑の三日月形が散り、黄土と赤茶の指を出す塊が重なる",
    en: "1970s– 9 colors. Yellow dashes and yellow-green crescents scattered on sand, under overlapping fingered patches of ochre and red-brown",
  },
  country: "es",
  group: "desert",
  env: ["arid"],
  era: "1970s",
  svg: false,
  colorNames: {
    イエロー: "Yellow",
    マスタード: "Mustard",
    ブリックブラウン: "Brick Brown",
    オリーブオーカー: "Olive Ochre",
  },
} satisfies PresetMeta;
