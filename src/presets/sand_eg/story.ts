import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "遅くとも 1961 年から使われている、エジプト軍の 2 色の砂漠迷彩。空挺などの精鋭部隊が着る。",
    en: "A two-color desert pattern used by the Egyptian Army since at least 1961 and worn by elite units.",
  },
  trivia: {
    ja: "暗い地に明るい塊を置いた別の柄と、色の関係が逆になっている。",
    en: "Its colors are the reverse of another Egyptian pattern, which sets light blobs on a dark ground.",
  },
  sources: [camopedia("Egypt")],
  related: ["daguet"],
} satisfies PresetStory;
