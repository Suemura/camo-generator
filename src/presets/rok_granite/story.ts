import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "韓国軍が 2010〜2011 年に導入したデジタル迷彩 (年は資料により異なる)。朝鮮半島の地形に多い花崗岩を手本にし、海兵隊を除く陸・海・空軍が使う。",
    en: "A digital pattern introduced by South Korea in 2010 or 2011, depending on the source. Modeled on the granite common on the Korean Peninsula, it is worn by the army, navy and air force, but not the marines.",
  },
  trivia: {
    ja: "試験では「花崗岩」「松」「岩」の 3 種類が比べられ、花崗岩の柄が選ばれた。海兵隊は独自の「波」模様を使う。",
    en: "Granite, pine and rock designs were tested, and granite won. The marines wear their own “wave” pattern.",
  },
  sources: [wikipedia("Granite_B"), camopedia("South_Korea")],
} satisfies PresetStory;
