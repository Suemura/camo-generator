import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "第二次大戦中のドイツで武装親衛隊向けに作られた両面刷りの迷彩。英語では Oak Leaf と呼ばれる。A 型と、輪の形が目立つ B 型があり、ここでは B 型の夏面をもとにしている。",
    en: "A reversible pattern made for the Waffen-SS in Second World War Germany, known in English as Oak Leaf. Of its two types, this is based on the summer side of type B, which is marked by ring shapes.",
  },
  trivia: {
    ja: "2000 年代のロシアの迷彩 SS-Leto は、この図案の影響を強く受けている。",
    en: "The Russian SS-Leto pattern of the 2000s was strongly influenced by this design.",
  },
  sources: [camopedia("Germany_-_pre-1945"), wikipedia("German_World_War_II_camouflage_patterns")],
  related: ["platanenmuster"],
} satisfies PresetStory;
