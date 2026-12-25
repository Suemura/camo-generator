import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "TAZ 90 の後継としてスイス軍が 2022 年からの導入を計画した迷彩。森だけでなく市街地を含むさまざまな環境に向ける。",
    en: "Planned as the successor to the TAZ 90, with introduction from 2022. It is meant for varied settings, towns included, not only forest.",
  },
  trivia: {
    ja: "名前は「多環境迷彩 16」を意味するドイツ語の略。模様の形は TAZ 90 のままで、黒がなくなり、茶とベージュが中心になった。Camopedia によれば、支給は 2023 年に段階的に始まった。",
    en: "The name is short for the German for “multi-environment camouflage pattern 16”. The shapes stay those of the TAZ 90, but black is gone and browns and beige dominate. According to Camopedia, it began to be issued in phases in 2023.",
  },
  sources: [
    wikipedia("TAZ_90"),
    camopedia("Switzerland"),
    {
      label: "Team-PAK: Tarnmuster CH-Armee",
      url: "https://www.team-pak.ch/tarnmuster-ch-armee.html",
    },
  ],
  related: ["taz90"],
} satisfies PresetStory;
