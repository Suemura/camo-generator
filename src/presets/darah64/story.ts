import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "インドネシア陸軍の特殊部隊 RPKAD（現在の Kopassus）が 1964 年に導入した迷彩。1980 年代半ばに使われなくなり、1990 年代に図案を少し変えて復活した。",
    en: "Introduced in 1964 by RPKAD, the Indonesian Army special forces now called Kopassus. It fell out of use in the mid-1980s and was revived in the 1990s with a slightly altered design.",
  },
  trivia: {
    ja: "名前はインドネシア語で「流れる血の迷彩」。Camopedia によれば、英国のデニソン・スモックを写すつもりが製造時の手違いで縦縞になったという。現行版は式典と訓練で着用される。",
    en: "The name is Indonesian for “flowing blood camouflage”. According to Camopedia it was meant to copy the British Denison smock, but a manufacturing error produced the vertical stripes. The current version is worn for ceremonies and training.",
  },
  sources: [camopedia("Indonesia")],
} satisfies PresetStory;
