import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ポーランド軍が 1993 年から使う、中央ヨーロッパの森林向け迷彩。緑の草木、茶色の樹皮や土、黒い影を 4 色で表す。",
    en: "In Polish service since 1993, for Central European woodland. Its four colors stand for greenery, bark and soil, and shadow.",
  },
  trivia: {
    ja: "「パンテラ」はポーランド語で「豹」。もとは特殊部隊 GROM のための柄で、大統領が演習で着たのを機に全軍へ広まったとされる。",
    en: "“Pantera” is Polish for “panther”. Made for the special forces unit GROM, it reportedly spread to the whole military after the president wore it at an exercise.",
  },
  sources: [wikipedia("Wz._93_Pantera"), camopedia("Poland")],
} satisfies PresetStory;
