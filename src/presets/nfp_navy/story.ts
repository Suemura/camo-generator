import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "NFP のうち、艦艇で働く要員のための配色。ベルギー海軍も 2021 年からオランダの被服計画に加わり、同じ迷彩を採用した。",
    en: "The NFP color scheme for personnel serving aboard ships. The Belgian Navy joined the Dutch clothing project in 2021 and adopted the same pattern.",
  },
  trivia: {
    ja: "オランダ国防省が公開した見本を重ねると、斑の形と位置はグリーンとほぼ一致し、違うのは色だけ。グリーンでは目立たない灰茶の小斑が、こちらでは明るいグレーベージュになっている。",
    en: "In the swatches published by the Dutch Ministry of Defence, the specks line up almost exactly with the green version; only the colors differ. The grey-brown specks that barely show in green become a light grey-beige here.",
  },
  sources: [
    wikipedia("Netherlands_Fractal_Pattern"),
    {
      label: "Wikimedia Commons",
      url: "https://commons.wikimedia.org/wiki/File:M19_NFP_Blue_-_Dutch_pattern.jpg",
    },
  ],
  related: ["nfp_green"],
} satisfies PresetStory;
