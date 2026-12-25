import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フィリピン沿岸警備隊が 2018 年に導入した青系のデジタル迷彩。2007 年から使っていた灰色の 6 色迷彩に代わった。",
    en: "A blue digital pattern introduced by the Philippine Coast Guard in 2018. It replaced a grey six-color pattern in use since 2007.",
  },
  trivia: {
    ja: "置き換えられた前の迷彩は、米軍の「チョコチップ」の柄を灰色にしたものだった。2020 年代初めには、より灰色に寄せた新型も現れた。",
    en: "The pattern it replaced was a grey take on the US “chocolate chip” design. A greyer version appeared in the early 2020s.",
  },
  sources: [camopedia("Philippines")],
} satisfies PresetStory;
