import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "NWU Type I 風 (米海軍)", en: "NWU Type I-inspired (US Navy)" },
  note: {
    ja: "2008〜2019 4 色。青灰の粗いピクセル",
    en: "2008–2019 4 colors. Coarse blue-grey pixels",
  },
  country: "us",
  group: "digital",
  env: ["urban", "transitional"],
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
