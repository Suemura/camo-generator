import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストラリア陸軍の迷彩。Crye 社の豪州向けマルチカムを国防科学技術グループが改修し、それまでの DPCU の配色を取り込んだ。2014 年 10 月に更新が始まった。",
    en: "The Australian Army's camouflage. The Defence Science and Technology Group reworked Crye's Australian Multicam and brought in the colors of the earlier DPCU. Replacement began in October 2014.",
  },
  trivia: {
    ja: "豆のような丸い形の連なりは、前の迷彩 DPCU の斑を思わせる。",
    en: "The rows of rounded, bean-like shapes recall the spots of the earlier DPCU.",
  },
  sources: [camopedia("Australia"), wikipedia("Australian_Multicam_Camouflage_Uniform")],
  related: ["auscam", "multicam", "mmpu"],
} satisfies PresetStory;
