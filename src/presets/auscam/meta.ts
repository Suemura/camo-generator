import type { PresetMeta } from "@/data/presets-meta";

export default {
  // DPCU は豪州本土の乾いた低木林を想定した汎用迷彩なので森林 + 移行帯
  label: { ja: "オーストラリア DPCU 風 (Auscam)", en: "Australian DPCU-inspired (Auscam)" },
  note: { ja: "1980 年代〜 5 色。丸い斑点", en: "1980s– 5 colors. Round spots" },
  country: "au",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1980s",
  svg: false,
} satisfies PresetMeta;
