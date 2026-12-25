import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア軍が 1998 年ごろに導入し、EMR に替わるまで標準としていた迷彩。軍のほか内務省でも使われた。",
    en: "Introduced around 1998 as the standard camouflage of the Russian Armed Forces, and also used by the Interior Ministry, until EMR replaced it.",
  },
  trivia: {
    ja: "縞に見える柄から「アルブース（スイカ）」と呼ばれる。「VSR-98」とも呼ばれるが、公式の名称ではないとされる。",
    en: "Its stripe-like look earned it the nickname “Arbuz” (watermelon). It is also called “VSR-98”, though that is said not to be an official designation.",
  },
  sources: [
    camopedia("Russia"),
    wikipedia("Flora_camouflage"),
    {
      label: "Wikipedia (ru): Флора (камуфляж)",
      url: "https://ru.wikipedia.org/wiki/%D0%A4%D0%BB%D0%BE%D1%80%D0%B0_(%D0%BA%D0%B0%D0%BC%D1%83%D1%84%D0%BB%D1%8F%D0%B6)",
    },
  ],
  related: ["emr", "vsr93"],
} satisfies PresetStory;
