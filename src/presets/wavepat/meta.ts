import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "WAVEPAT 風 (韓国海兵隊)", en: "WAVEPAT-inspired (ROK Marines)" },
  note: {
    ja: "2010〜 4 色。黒・オリーブグリーン・サンド・ライトタンのピクセルが、向きを変えながら波のように斜めに流れる",
    en: "2010– 4 colors. Black, olive green, sand and light tan pixels run diagonally in waves that slowly change direction",
  },
  country: "kr",
  group: "digital",
  env: ["marine", "forest", "transitional"],
  era: "2010s",
  svg: true,
} satisfies PresetMeta;
