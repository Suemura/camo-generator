import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海兵隊が森林版とあわせて導入した、砂漠向けのデジタル迷彩。それまでの 3 色砂漠迷彩を置き換えた。",
    en: "The desert counterpart of the US Marine Corps' digital woodland pattern. It replaced the three-color desert uniform.",
  },
  trivia: {
    ja: "2001 年ごろの試作品には灰色が混ざっていたが、正式版では外された。",
    en: "Prototypes from around 2001 included patches of grey, which were dropped from the final version.",
  },
  sources: [wikipedia("MARPAT"), camopedia("USA")],
  related: ["dcu", "marpat"],
} satisfies PresetStory;
