import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ポーランド軍が 1989 年に採用した迷彩。爬虫類の皮膚のような柄で、1993 年頃から wz.93 パンテラに置き換えられた。",
    en: "Adopted by the Polish military in 1989, with a design like reptile skin. The wz. 93 Pantera began to replace it around 1993.",
  },
  trivia: {
    ja: "ポーランド語で「蛙」を意味する「ジャバ (Żaba)」の名でも知られる。英語圏の収集家は「レプタイル（爬虫類）」と呼ぶ。",
    en: "It is also known as Żaba, Polish for “frog”. English-speaking collectors call it the “reptile” pattern.",
  },
  sources: [camopedia("Poland"), wikipedia("Wz._89_Puma")],
  related: ["wz93"],
} satisfies PresetStory;
