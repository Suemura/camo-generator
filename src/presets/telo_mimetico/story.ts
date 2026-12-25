import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "イタリア軍が 1929 年に導入した、世界初の量産迷彩とされる柄。はじめはテントや雨具を兼ねる布に使われ、1942 年から空挺部隊の服にもなった。",
    en: "Introduced by the Italian army in 1929 and regarded as the first mass-produced camouflage. First printed on cloth for tents and rain ponchos, it was used for paratroopers' smocks from 1942.",
  },
  trivia: {
    ja: "名前はイタリア語で「迷彩の布」。1990 年代初めまで使われ、使用期間が世界で最も長い迷彩ともいわれる。",
    en: "The name is Italian for “camouflage cloth”. In use until the early 1990s, it is said to be the longest-serving camouflage in the world.",
  },
  sources: [wikipedia("Telo_mimetico"), camopedia("Italy")],
} satisfies PresetStory;
