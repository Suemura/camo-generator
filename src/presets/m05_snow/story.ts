import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フィンランド国防軍の雪原用迷彩。森林用 M05 を 2 色にした柄で、通常の戦闘服の上に重ねて着る。",
    en: "The Finnish Defence Forces' snow pattern. A two-color version of the woodland M05, it is worn over the regular combat uniform.",
  },
  trivia: {
    ja: "強い降雪の中では、数十メートル先の人にも気付きにくくなるとされる。",
    en: "In dense snowfall it is said to make a person hard to spot from only a few dozen meters away.",
  },
  sources: [wikipedia("M05"), camopedia("Finland")],
  related: ["m05"],
} satisfies PresetStory;
