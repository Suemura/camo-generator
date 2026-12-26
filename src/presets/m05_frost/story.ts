import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フィンランド国防軍の M05 迷彩のうち、寒冷期の防寒服や毛皮帽に使う配色。フィンランド語で Pakkaskuvio（霜の柄）と呼ばれる。",
    en: "The color scheme of the Finnish Defence Forces' M05 camouflage used for cold weather suits and fur hats. It is called Pakkaskuvio (“frost pattern”) in Finnish.",
  },
  trivia: {
    ja: "森林型の明るい緑を、秋や冬に多く見られる灰色に置き換えた配色とされる。雪型と違って白地ではなく、土色の地を残している。",
    en: "It is described as the woodland pattern with its bright green swapped for grey, a more common color in autumn and winter. Unlike the snow pattern, it keeps an earth-colored ground instead of white.",
  },
  sources: [
    camopedia("Finland"),
    wikipedia("M05"),
    {
      label: "Wikipedia (fi): Maastokuvio M05",
      url: "https://fi.wikipedia.org/wiki/Maastokuvio_M05",
    },
  ],
  related: ["m05", "m05_snow"],
} satisfies PresetStory;
