import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スペイン領サハラで使われた砂漠用の迷彩で、主な使用者はスペイン外人部隊。登場した年は資料で割れ、Camopedia は 1974〜75 年、ICUS は 1975〜77 年とする。Camopedia によると、サハラ撤退後はカナリア諸島の部隊も着た。",
    en: "A desert camouflage used in Spanish Sahara, worn mainly by the Spanish Legion. Sources disagree on the dates: Camopedia gives 1974–75, ICUS 1975–77. According to Camopedia, units stationed in the Canary Islands also wore it after the withdrawal from the Sahara.",
  },
  trivia: {
    ja: "Camopedia は、茶の多いロコソ（M59）と緑の多い版に続く、「アメーバ」系統の 3 番目の版としている。スペインの収集家のサイト Gagomilitaria は「ラガルト（トカゲ）」とも呼ばれたと書き、鮮やかな色がすぐに褪せるため、きれいな品は珍しいとする。",
    en: "Camopedia counts it as the third “amoeba” pattern, after the brown-dominant Rocoso (M59) and a green-dominant version. The Spanish collector's site Gagomilitaria says it was also known as “lagarto” (lizard), and that well-preserved examples are rare because the bright colors faded quickly.",
  },
  sources: [
    camopedia("Spain"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
    {
      label: "Gagomilitaria: El camuflaje español",
      url: "https://gagomilitaria.blogspot.com/2015/12/el-camuflaje-espanol.html",
    },
  ],
  related: ["m59es"],
} satisfies PresetStory;
