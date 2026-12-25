import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ブルガリア軍が 1979 年頃に導入した迷彩。ドイツのスプリンター迷彩から派生した系統で、主に空挺・情報・特殊部隊に支給された。",
    en: "Introduced by the Bulgarian military around 1979. It descends from the German splinter pattern and was issued mainly to airborne, intelligence and special forces troops.",
  },
  trivia: {
    ja: "それまでのブルガリア版と違い、多角形どうしが触れていない。1980 年代にはアフガニスタンにも輸出された。",
    en: "Unlike earlier Bulgarian versions, its polygons do not touch each other. It was also exported to Afghanistan in the 1980s.",
  },
  sources: [
    camopedia("Bulgaria"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["splinter"],
} satisfies PresetStory;
