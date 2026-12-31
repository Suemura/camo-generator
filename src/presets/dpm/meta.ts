import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "DPM 風 (英国)", en: "DPM-inspired (UK)" },
  note: {
    ja: "1960 年代〜 4 色。筆致状の有機形状",
    en: "1960s– 4 colors. Brushstroke-like organic shapes",
  },
  country: "uk",
  group: "woodland",
  env: ["forest"],
  era: "1960s",
  svg: false,
  credit:
    'Contains public sector information licensed under the Open Government Licence v1.0 (https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/). Pattern derived from "DPM Combat 95 Camouflage Material MOD 45149982.jpg" (Photo: Cpl Adrian Harlen RLC/MOD), modified. https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg',
} satisfies PresetMeta;
