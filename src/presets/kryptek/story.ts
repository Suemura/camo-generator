import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国 Kryptek 社の商用迷彩。2012 年の米陸軍の迷彩更新計画で、最終候補に残った 1 社の図案。ハイランダーは、乾燥地と森林の中間の環境に向けた配色。",
    en: "A commercial pattern by Kryptek of the US, whose designs were among the finalists in the US Army's camouflage improvement effort of 2012. Highlander is its colorway for transitional terrain.",
  },
  trivia: {
    ja: "同じ図案の配色違いに、砂漠向けのノマドと森林向けのマンドレイクがある。",
    en: "The same design comes in other colorways, including Nomad for desert and Mandrake for woodland.",
  },
  sources: [
    camopedia("Commercial_Camouflage_Patterns"),
    wikipedia("Operational_Camouflage_Pattern"),
    {
      label: "Camoking: Kryptek Highlander",
      url: "https://www.camoking.co.uk/pattern/kryptek-highlander",
    },
  ],
  related: ["multicam", "puma89"],
} satisfies PresetStory;
