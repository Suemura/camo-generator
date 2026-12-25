import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スペイン陸軍が 1959〜60 年に導入した迷彩。Camopedia は、空挺部隊、特殊作戦中隊（COE）、スペイン外人部隊が使い、1980 年代半ばから減ったとする。スペインの収集家の資料は、陸軍初の迷彩服とし、イフニ戦争（1957〜58）で装備の不足が明らかになった後の近代化の一つに挙げている。",
    en: "A camouflage introduced by the Spanish Army in 1959–60. According to Camopedia it was worn by paratroops, special operations companies (COE) and the Spanish Legion, and declined from the mid-1980s. A Spanish collector's site calls it the army's first camouflage uniform, part of the modernization that followed the equipment shortfalls exposed by the Ifni War (1957–58).",
  },
  trivia: {
    ja: "「ロコソ」は「岩の多い」という意味の通称で、収集家には「ブラウン・アメーバ」とも呼ばれる。スペインの収集家のサイト Gagomilitaria によると、最初の M-59 の服は両面で着られ、茶の多い面がロコソ、裏は緑の多い面だった。",
    en: "“Rocoso” (rocky) is a popular name; collectors also call it “brown amoeba”. The Spanish collector's site Gagomilitaria says the original M-59 uniform was reversible, with the brown-dominant rocoso side backed by a green-dominant one.",
  },
  sources: [
    camopedia("Spain"),
    {
      label: "Gagomilitaria: El camuflaje español",
      url: "https://gagomilitaria.blogspot.com/2015/12/el-camuflaje-espanol.html",
    },
  ],
} satisfies PresetStory;
