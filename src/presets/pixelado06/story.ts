import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "コロンビア軍が 2006 年に採用したデジタル迷彩。森林用と砂漠用があり、これは森林用の色。",
    en: "The digital pattern Colombia adopted in 2006 in woodland and desert versions. This is the woodland coloring.",
  },
  trivia: {
    ja: "2021 年 11 月に後継のカマレオン迷彩が発表され、2022 年 12 月から切り替えが始まった。",
    en: "Its successor, the Camaleón pattern, was announced in November 2021 and began replacing it in December 2022.",
  },
  sources: [camopedia("Colombia")],
  related: ["marpat"],
} satisfies PresetStory;
