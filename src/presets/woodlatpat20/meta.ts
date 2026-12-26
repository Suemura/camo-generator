import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "WoodLatPat 風 (ラトビア)", en: "WoodLatPat-inspired (Latvia)" },
  note: {
    ja: "2020〜 5 色。三角形や不揃いな四角形の細かい破片が敷き詰まり、緑の一部は淡い石色の粒で移り変わる",
    en: "2020– 5 colors. Packed shards of triangles and uneven quadrilaterals, some of the green ones fading into pale stone specks",
  },
  country: "lv",
  group: "geometric",
  env: ["forest"],
  era: "2020s",
  svg: false,
  colorNames: { ストーン: "Stone", ペールストーン: "Pale Stone" },
} satisfies PresetMeta;
