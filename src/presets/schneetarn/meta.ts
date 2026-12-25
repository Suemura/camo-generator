import type { PresetMeta } from "@/data/presets-meta";

export default {
  // TacGear の商用スノー迷彩。仏 13e RDP が雪中で使用する。country は製造元のドイツ
  label: { ja: "Schneetarn 風 (スノー)", en: "Schneetarn-inspired (snow)" },
  note: { ja: "3 色。白地に黒とオリーブ", en: "3 colors. Black and olive on white" },
  country: "de",
  group: "other",
  env: ["snow"],
  era: "2000s",
  svg: false,
} satisfies PresetMeta;
