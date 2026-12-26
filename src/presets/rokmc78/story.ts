import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "韓国海兵隊が 1991 年まで使った迷彩。登場の時期は資料で割れ、1978 年の演習「双龍 10」で初めて公に確認されたとするもの (開発はそれ以前の可能性) と、1980 年からとするものがある。韓国製の同じ図案は、チリ南部の陸軍・海兵隊が 1970 年から使ったともされる。",
    en: "Worn by the Republic of Korea Marine Corps until 1991. Sources disagree on when it appeared: one says it was first seen publicly at the 1978 Ssangyong 10 exercise and may have been developed earlier, another dates it from 1980. Yet South Korean-made fabric of the same design is also said to have been worn by army and marine units in southern Chile from 1970.",
  },
  trivia: {
    ja: "「タートルシェル (亀甲)」「エッグシェル」「geometric」はどれも通称。首都警備司令部の「維新服」も同じくタートルシェルと呼ばれるが、六角形を並べた別の図案。",
    en: "“Turtle shell”, “eggshell” and “geometric” are all nicknames. The “Yusin” uniform of the Capital Garrison Command is also called turtle shell, but that is a different design built from hexagons.",
  },
  sources: [
    camopedia("South_Korea"),
    camopedia("Chile"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
} satisfies PresetStory;
