import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米陸軍が 2004 年に採用した、市街地・砂漠・森林を 1 着でまかなうためのデジタル迷彩。多くの環境で目立つと批判され、2019 年に廃止された。",
    en: "Adopted by the US Army in 2004 as one digital pattern for city, desert and woodland. Criticized for standing out in most of them, it was retired in 2019.",
  },
  trivia: {
    ja: "事前の試験で勝ったのは別の迷彩だった。UCP は、ほかの迷彩との比較試験をしないまま採用された。",
    en: "A different pattern had won the Army's trials. UCP was adopted without being field-tested against other patterns.",
  },
  sources: [wikipedia("Universal_Camouflage_Pattern"), camopedia("USA")],
  related: ["marpat"],
} satisfies PresetStory;
