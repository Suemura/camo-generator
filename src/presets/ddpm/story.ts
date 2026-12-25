import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "英国軍の DPM を砂漠向けの 2 色にした迷彩。1990〜91 年の湾岸戦争に合わせて急いで支給された。",
    en: "A two-color desert version of British DPM, issued in a hurry for the Gulf War of 1990–91.",
  },
  trivia: {
    ja: "英国は 1980 年代に 4 色の砂漠版を作ったが、自軍では使わずイラクに販売していた。2 色版はその後に作られた。",
    en: "Britain had made a four-color desert version in the 1980s, but sold it to Iraq instead of issuing it. The two-color version came later.",
  },
  sources: [camopedia("United_Kingdom")],
  related: ["dpm"],
} satisfies PresetStory;
