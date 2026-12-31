import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "モロッコ軍が 1990 年代に取り入れた、リザード系の砂漠迷彩。乾燥の激しい地域や海外派遣で着られる。",
    en: "A desert version of the lizard family introduced by Morocco in the 1990s, worn in very arid regions and on overseas deployments.",
  },
  trivia: {
    ja: "リザード系はフランスの空挺部隊が 1950 年代に着た迷彩が始まりで、北アフリカや中東の多くの国に広まった。",
    en: "The lizard family began with French paratroopers in the 1950s and spread to many countries in North Africa and the Middle East.",
  },
  sources: [camopedia("Morocco")],
  related: ["lizard", "lizard_gr"],
} satisfies PresetStory;
