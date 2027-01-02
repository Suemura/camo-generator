import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランスのリザード迷彩をもとに 1970 年代半ばに作られ、のちにギリシャ軍の標準になった迷彩。",
    en: "Made in the mid-1970s after the French lizard pattern, it later became the standard camouflage of the Greek armed forces.",
  },
  trivia: {
    ja: "2023 年の終わりに、この系統を更新した新しいリザード迷彩への切り替えが発表された。",
    en: "In late 2023 Greece announced a move to an updated version of this lizard family.",
  },
  sources: [camopedia("Greece")],
  related: ["lizard", "lizard_sy"],
} satisfies PresetStory;
