import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "レッドリザード風 (シリア)", en: "Red Lizard-inspired (Syria)" },
  note: {
    ja: "1970 年代半ば〜 4 色。灰色の地に、赤と暗い緑の太い刷毛縞が横に流れる。重なった所は暗い赤茶",
    en: "1970s– 4 colors. Broad red and dark green brush stripes sweep across a grey ground and turn dark red-brown where they overlap",
  },
  country: "sy",
  group: "stroke",
  env: ["arid", "transitional"],
  era: "1970s",
  svg: false,
  colorNames: { ダークレッドブラウン: "Dark Red Brown" },
} satisfies PresetMeta;
