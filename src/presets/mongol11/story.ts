import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "モンゴル軍が 2011 年に導入したデジタル迷彩。それまでの 3 色の乾燥地用迷彩を、角片で描き直した柄。",
    en: "A digital pattern introduced to the Mongolian Armed Forces in 2011. It redraws the earlier three-color arid pattern in pixels.",
  },
  trivia: {
    ja: "元になった 3 色迷彩は、薄茶の地に焦げ茶と茶の塊を置き、黒を少しだけ混ぜていた。",
    en: "The pattern it came from set dark and medium brown shapes, with small patches of black, on light brown.",
  },
  sources: [camopedia("Mongolia")],
} satisfies PresetStory;
