import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ノルウェー軍が 1998 年頃に導入した標準迷彩。それまでの M/75 とよく似た図案で、配色が違う。",
    en: "The standard camouflage of the Norwegian Armed Forces, introduced around 1998. Its shapes closely follow the older M/75 pattern, in different colors.",
  },
  trivia: {
    ja: "同じ系統の砂漠用が 2003 年に登場した。2025 年からは新しい戦闘服の配備が始まり、M/98 は順次置き換えられる予定。",
    en: "A desert version followed in 2003. A new combat uniform began to arrive in 2025 and is due to replace M/98 over time.",
  },
  sources: [
    wikipedia("M98_camouflage_pattern"),
    camopedia("Norway"),
    {
      label: "Joint Forces News",
      url: "https://www.joint-forces.com/kit-camo/33505-norwegian-army-m98-pattern",
    },
  ],
} satisfies PresetStory;
