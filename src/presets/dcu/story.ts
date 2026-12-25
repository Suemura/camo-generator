import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米軍が 1990 年代初めから本格配備した砂漠迷彩。植物の少ない砂地に合わせ、それまでの 6 色砂漠迷彩に代わって採用された。",
    en: "A US desert pattern fielded in quantity from the early 1990s. Made for sandy, sparsely vegetated ground, it replaced the earlier six-color desert pattern.",
  },
  trivia: {
    ja: "愛称は「コーヒーステイン (コーヒーのしみ)」。湾岸戦争にはほとんど間に合わず、ごく少数だけが届いた。",
    en: "Nicknamed “coffee stain”, it came almost too late for the Gulf War: only a few examples are known to have reached troops there.",
  },
  sources: [camopedia("USA"), wikipedia("Desert_Camouflage_Uniform")],
} satisfies PresetStory;
