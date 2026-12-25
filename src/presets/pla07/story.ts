import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国人民解放軍が 2007 年に導入した、一般部隊向けの汎用デジタル迷彩。それまでの 87 式迷彩に代わって採用された。",
    en: "A general-purpose digital pattern introduced by China's People's Liberation Army in 2007 for regular troops, replacing the older Type 87 camouflage.",
  },
  trivia: {
    ja: "07 式には汎用のほか、砂漠・林地・海洋・市街地などの配色がある。2021 年に後継の「星空迷彩」が発表された。",
    en: "The Type 07 family also has desert, woodland, ocean and urban versions. Its successor, the “Starry Sky” camouflage, was announced in 2021.",
  },
  sources: [camopedia("China")],
} satisfies PresetStory;
