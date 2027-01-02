import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "タイ海兵隊が 2009〜10 年ごろに採用した独自のデジタル迷彩。1990 年代からの迷彩に代わって着られている。",
    en: "The Royal Thai Marine Corps’ own digital pattern, adopted around 2009–10 in place of its 1990s design.",
  },
  trivia: {
    ja: "1990 年代の柄は、使う布によって色合いが少しずつ違っていた。",
    en: "The colors of the 1990s design varied somewhat with the fabric it was printed on.",
  },
  sources: [camopedia("Thailand")],
  related: ["marpat"],
} satisfies PresetStory;
