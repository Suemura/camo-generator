import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "東ドイツ軍が 1965 年から、国がなくなる 1990 年まで使った迷彩。灰緑の地に、雨のような茶色の縦線だけを並べている。",
    en: "Used by the East German army from 1965 until the country ceased to exist in 1990. It is nothing but rain-like brown dashes on grey-green.",
  },
  trivia: {
    ja: "ポーランドやチェコスロバキアなど、当時の東側諸国では雨のような柄が好まれた。第二次大戦期のドイツ迷彩にある雨線の影響とみられている。",
    en: "“Rain” patterns were common across the Warsaw Pact, including Poland and Czechoslovakia. The idea probably came from the rain lines in German WWII camouflage.",
  },
  sources: [camopedia("East_Germany")],
  related: ["splinter"],
} satisfies PresetStory;
