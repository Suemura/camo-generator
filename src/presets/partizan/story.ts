import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシアの装備メーカー SPOSN（SSO）の迷彩服「パルチザン」で知られる図案。柄の名前は SS-Leto（夏）で、第二次大戦中のドイツの樫の葉迷彩の影響が強い。",
    en: "A pattern best known from the Partizan suit made by the Russian gear maker SPOSN (SSO). The print itself is called SS-Leto (summer) and draws heavily on German oak leaf camouflage of the Second World War.",
  },
  trivia: {
    ja: "「パルチザン」は本来は服の名前で、別の柄の服にも使われる。年代は 2004 年頃とする資料が多いが、製造元の一次資料は見つかっていない。",
    en: "Partizan is properly the name of the suit, which also comes in other patterns. Most sources date the print to about 2004, but no primary source from the maker has been found.",
  },
  sources: [
    camopedia("Russia"),
    {
      label: "T.REX ARMS: Partizan",
      url: "https://www.trex-arms.com/articles/partizan-russias-iconic-camo-pattern-957",
    },
  ],
  related: ["eichenlaub"],
} satisfies PresetStory;
