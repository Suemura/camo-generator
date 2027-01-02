import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "ESTDCU 迷彩風 (エストニア)", en: "ESTDCU-inspired (Estonia)" },
  note: {
    ja: "2006〜 4 色。黄緑とオリーブに赤錆色が混じる、角片の大きなデジタル迷彩",
    en: "2006– 4 colors. Large pixels of yellow-green and olive with rust red",
  },
  country: "ee",
  group: "digital",
  env: ["forest", "transitional"],
  era: "2000s",
  svg: false,
  colorNames: { ブラックパープル: "Black Purple", ラスト: "Rust" },
} satisfies PresetMeta;
