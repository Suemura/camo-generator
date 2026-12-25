import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米陸軍が中東への派兵を想定して 1960 年代半ばから研究した砂漠迷彩。主に 1981〜1991 年に生産され、湾岸戦争やソマリアで使われた。",
    en: "A desert pattern the US Army began researching in the mid-1960s in case of deployment to the Middle East. Produced mainly from 1981 to 1991, it was worn in the Gulf War and Somalia.",
  },
  trivia: {
    ja: "手本になったのは中東ではなくカリフォルニアの岩砂漠。小石を表す黒い斑点から「チョコチップ」の愛称で知られる。",
    en: "It was modeled on California's rocky deserts, not the Middle East. The black pebble marks earned it the nickname “chocolate chip”.",
  },
  sources: [camopedia("USA")],
  related: ["dcu"],
} satisfies PresetStory;
