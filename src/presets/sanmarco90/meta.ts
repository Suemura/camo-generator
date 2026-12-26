import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "サン・マルコ海兵連隊風 (イタリア)", en: "San Marco Marines-inspired (Italy)" },
  note: {
    ja: "1990 年頃〜 5 色。茶の地に、縁がスプレーのように散った黄土・オリーブ・黒・淡いベージュの塊が重なる",
    en: "c. 1990– 5 colors. Ochre, olive, black and pale beige patches with sprayed, speckled edges over brown",
  },
  country: "it",
  group: "woodland",
  env: ["marine", "transitional"],
  era: "1990s",
  svg: false,
  colorNames: { ペールベージュ: "Pale Beige" },
} satisfies PresetMeta;
