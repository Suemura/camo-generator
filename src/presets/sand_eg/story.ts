import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "遅くとも 1961 年から使われている、エジプト軍の 2 色の砂漠迷彩。空挺などの精鋭部隊が着る。",
    en: "A two-color desert pattern used by the Egyptian Army since at least 1961 and worn by elite units.",
  },
  trivia: {
    ja: "黒茶の塊は全体の 3 割弱で、残りは砂色のまま。離れて見ると牛の模様に似ている。",
    en: "The dark blobs cover less than a third of the cloth and the rest stays sand, so from a distance it looks like a cow’s coat.",
  },
  sources: [camopedia("Egypt")],
} satisfies PresetStory;
