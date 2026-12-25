import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "韓国海兵隊のデジタル迷彩。Camopedia は採用を 2010 年とする。2011 年 1 月の報道では、国防部の承認を受け、同年 9 月の新兵から着る予定とされた。",
    en: "The digital camouflage of the South Korean Marine Corps. Camopedia dates its adoption to 2010. A January 2011 news report said the defense ministry had approved it and recruits would wear it from that September.",
  },
  trivia: {
    ja: "柄は砂と波をかたどったとされる。実物には海兵隊の小さな紋章が混じるが、ここでは再現していない。",
    en: "The design is said to depict sand and waves. The real fabric hides small Marine Corps emblems, which are left out here.",
  },
  sources: [
    camopedia("South_Korea"),
    {
      label: "京郷新聞 (경향신문, 2011-01-09)",
      url: "https://www.khan.co.kr/article/201101092110075",
    },
  ],
  related: ["rok_granite"],
} satisfies PresetStory;
