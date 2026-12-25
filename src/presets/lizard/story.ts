import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランス軍の空挺部隊が 1950 年代初めから使い、アルジェリア戦争で有名になった迷彩。横縞で、立った人の縦長の輪郭を崩す。",
    en: "Worn by French airborne troops from the early 1950s and made famous by the Algerian War. Its horizontal strokes break up the upright shape of a standing person.",
  },
  trivia: {
    ja: "フランスでの呼び名は「ヒョウ柄」。「リザード (トカゲ)」は、これを着た空挺兵のあだ名が迷彩の名前として広まったもの。",
    en: "The French called it “leopard”. “Lizard” was a nickname for the paratroopers who wore it, and later stuck to the pattern itself.",
  },
  sources: [camopedia("Lizard"), wikipedia("Lizard_(camouflage)")],
  related: ["cce", "tigerstripe"],
} satisfies PresetStory;
