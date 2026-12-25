import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 南ベトナムで配備された緑優勢版。M81 の原型
  label: { ja: "ERDL 風 (米国 lowland)", en: "ERDL-inspired (US, lowland)" },
  note: {
    ja: "1967〜 4 色。M81 の原型、緑優勢で細かい",
    en: "1967– 4 colors. M81 predecessor, green-dominant and finer",
  },
  country: "us",
  group: "woodland",
  env: ["jungle"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
