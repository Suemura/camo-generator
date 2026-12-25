import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フィンランド国防軍の森林迷彩。自国の森の写真をデジタル処理して 4 色にまとめたもので、2007 年ごろから部隊に行き渡った。",
    en: "The Finnish Defence Forces' woodland pattern. Photos of Finnish forests were digitally reduced to four colors, and troops received it from around 2007.",
  },
  trivia: {
    ja: "濃い灰色は森の中の影を表す。図案は軍が権利を管理していたが、2016 年から民間でも使えるようになった。",
    en: "The charcoal grey represents forest shadows. Once restricted by the military, the design became available to the public in 2016.",
  },
  sources: [wikipedia("M05"), camopedia("Finland")],
} satisfies PresetStory;
