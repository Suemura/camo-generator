import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "DPDU 風 (オーストラリア)", en: "DPDU-inspired (Australia)" },
  note: {
    ja: "2003〜 5 色。DPCU と同じ丸い斑点を、黄みの砂色・灰・藤色・赤茶に替えた砂漠用",
    en: "2003– 5 colors. DPCU spots recolored for desert in yellowish sand, greys, mauve and red brown",
  },
  country: "au",
  group: "desert",
  env: ["arid"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
