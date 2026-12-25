import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツ軍がフレックターンを砂漠向けの 3 色にした迷彩。ソマリア派遣などを見すえて 1993 年に試験が始まり、1990 年代末に正式版となった。",
    en: "The German military's three-color desert version of Flecktarn. Trials began in 1993 ahead of deployments such as Somalia, and the official version followed in the late 1990s.",
  },
  trivia: {
    ja: "ドイツ語で「砂漠迷彩」の意味。初期には「トロペンターン (熱帯迷彩)」とも呼ばれたが、これは別の熱帯用フレックターンの愛称でもある。",
    en: "The name means “desert camouflage”. It was first nicknamed “Tropentarn” (tropical camouflage), a name also given to a separate hot-weather Flecktarn.",
  },
  sources: [camopedia("Germany"), wikipedia("Flecktarn")],
  related: ["flecktarn"],
} satisfies PresetStory;
