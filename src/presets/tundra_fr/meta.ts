import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "Tundra 風 (フランス)", en: "Tundra-inspired (France)" },
  note: {
    ja: "4 色。広い白地に、太い緑の帯と細いピンクがかったタンの帯が枝分かれしながら続く。2 つの白はほとんど見分けがつかない",
    en: "4 colors. Broad green bands and thinner pinkish-tan ones branch across a wide white ground made of two barely distinguishable whites",
  },
  country: "fr",
  group: "other",
  env: ["snow"],
  // 2004 年ごろとする資料が 1 つあるだけなので、note の先頭に年は書かない
  era: "2000s",
  svg: false,
  colorNames: { ピンクタン: "Pinkish Tan" },
} satisfies PresetMeta;
