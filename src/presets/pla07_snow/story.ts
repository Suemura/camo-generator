import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国人民解放軍の 07 式のうち、極寒の地域に置かれた部隊が着る白い外衣の柄。白地に、オリーブ系の四角い点をまばらに散らしている。",
    en: "From the Chinese People's Liberation Army's Type 07 family, printed on a white outer garment for units stationed in extremely cold regions. Sparse olive-toned square dots are scattered on white.",
  },
  trivia: {
    ja: "Camopedia は、全体の印象がドイツ軍の Schneetarn に似ており、おそらくそれが元になったと見ている。外衣の採用年は書かれておらず、ここでは 07 式が登場した 2007 年に合わせて分類した。",
    en: "Camopedia notes that the overall effect resembles the German Army's Schneetarn, which it considers the probable origin of the design. It gives no adoption date for this garment; the era shown here follows the 2007 debut of the Type 07 series.",
  },
  sources: [camopedia("China")],
  related: ["pla07", "schneetarn_bw"],
} satisfies PresetStory;
