import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "AMCU 風 (オーストラリア)", en: "AMCU-inspired (Australia)" },
  note: {
    ja: "2014〜 6 色。砂色の地に黄緑・黄土・赤茶の横長の面が重なり、灰緑の豆形が連なる",
    en: "2014– 6 colors. Yellow-green, ochre and red-brown bands overlap on sand, with bean-shaped grey-green blobs",
  },
  country: "au",
  group: "other",
  env: ["transitional", "forest"],
  era: "2010s",
  svg: false,
  colorNames: { ダークグレーグリーン: "Dark Grey Green", ペールピンク: "Pale Pink" },
} satisfies PresetMeta;
