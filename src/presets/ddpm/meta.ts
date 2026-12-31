import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "デザート DPM 風 (DDPM)", en: "Desert DPM-inspired (DDPM)" },
  note: {
    ja: "1990 年代〜 2 色。サンド地にブラウン",
    en: "1990s– 2 colors. Brown on a sand ground",
  },
  country: "uk",
  group: "desert",
  env: ["arid"],
  era: "1990s",
  svg: false,
  credit:
    'Contains public sector information licensed under the Open Government Licence v1.0 (https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/). Pattern derived from "DPM Combat 95 Camouflage Material MOD 45149982.jpg" (Photo: Cpl Adrian Harlen RLC/MOD), modified. https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg',
} satisfies PresetMeta;
