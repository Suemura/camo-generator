import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国人民解放軍の「星空」迷彩のうち、雪に覆われた地域へ展開する隊員に支給される版。Camopedia は「19/21 式 雪地」と呼び、服と装備の両方に使われるとしている。",
    en: "The version of the Chinese People's Liberation Army's “Starry Sky” (Xingkong) family issued to personnel deploying to snow-covered regions. Camopedia calls it the 19/21 Snow and says it is printed on both uniforms and equipment.",
  },
  trivia: {
    ja: "同じ星空迷彩でも、ジャングルなどの配色とは図案が違い、白地に 1 色の飛沫だけでできている。雪地版の採用年は確認できておらず、ここでは系列の全軍採用が公式に確認された 2021 年に合わせて分類した。",
    en: "Although it belongs to the same family, its design differs from the jungle and other colorways: just one color of spatter on white. Its own adoption date is unconfirmed; the era shown here follows 2021, when adoption of the family across the PLA was officially confirmed.",
  },
  sources: [camopedia("China")],
  related: ["xingkong21", "pla07_snow"],
} satisfies PresetStory;
