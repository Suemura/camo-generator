import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "クラックドアース迷彩風 (サウジアラビア)",
    en: "Cracked Earth-inspired (Saudi Mujahideen Force)",
  },
  note: {
    ja: "2010 年代 (採用年は不明、2016 年まで使用) 2 色。白い地を太い黒の線が網目に区切る",
    en: "2010s (start year unknown, in service until 2016) 2 colors. A white ground divided by a net of thick black lines",
  },
  country: "sa",
  group: "geometric",
  env: ["arid"],
  era: "2010s",
  svg: false,
  colorNames: { ブルーブラック: "Blue Black" },
} satisfies PresetMeta;
