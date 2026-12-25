import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "海上自衛隊が 2010 年代に導入した、作業服用の青系デジタル迷彩。Camopedia は青と紫の配色と説明している。",
    en: "A blue digital pattern for working uniforms, introduced by the Japan Maritime Self-Defense Force in the 2010s. Camopedia describes its colors as blue and purple.",
  },
  trivia: {
    ja: "海で姿を隠す効果はあまり期待されず、海上自衛官だと見分けやすくする意味が大きいと見られている。",
    en: "It is thought to do little to hide anyone at sea; making naval personnel easy to recognize is seen as its main role.",
  },
  sources: [
    camopedia("Japan"),
    {
      label: "WHITEORDER: 自衛隊の迷彩ガイド",
      url: "https://whiteorder.net/jsdf-camouflage-patterns-guide/",
    },
  ],
  related: ["jasdf_digital"],
} satisfies PresetStory;
