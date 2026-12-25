import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ベトナム人民軍が 2017 年に導入した K17 迷彩の海軍型。陸軍・海軍・沿岸警備隊・空軍などの配色があり、同じ原図を色違いで使う。",
    en: "The Navy version of K17, introduced by the Vietnam People’s Army in 2017. The Army, Navy, Coast Guard and Air Force versions share one design in different colors.",
  },
  trivia: {
    ja: "K17 は期待したほど評判も効果も良くなかったとされ、2019 年に、米軍の ERDL を下敷きにした新しい系列（後の K20）への切り替えが発表された。",
    en: "K17 is said to have been less popular and effective than hoped. In 2019 a new series loosely based on the US ERDL pattern, later named K20, was announced to replace it.",
  },
  sources: [camopedia("Vietnam")],
} satisfies PresetStory;
