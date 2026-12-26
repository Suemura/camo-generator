import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フィリピン陸軍の特殊部隊やスカウトレンジャーが着た迷彩。南ベトナム空挺部隊の通称「ピンクス」をゆるやかに手本にしている。Camopedia は 1977 年 5 月の導入とするが、この年を他の資料では確かめられておらず、ICUS は「1970 年代〜1990 年代初め」とだけ記す。",
    en: 'Worn by Philippine Army Special Forces and Scout Rangers, and loosely based on the South Vietnamese airborne design nicknamed "pinks". Camopedia dates its introduction to May 1977, but we could not confirm that year elsewhere: ICUS gives only "1970s to early 1990s".',
  },
  trivia: {
    ja: "緑が強い布と赤が強い布がある。赤い方は 1979 年からという説と、製造回ごとの色のばらつきにすぎないという見方があり、定まっていない。ここでは赤が強い布に合わせた。文献は 7 色とするが、手本の布で見分けられたのは 6 色と、版の重なりの色だった。",
    en: "Some cloth is greener and some redder. One account says the red version was not issued until 1979, while another view is that the colors simply varied between production runs. This preset follows a red-dominant cloth. Sources count seven colors; on that cloth we could tell apart six, plus the shade where two of them overlap.",
  },
  sources: [
    camopedia("Philippines"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["brushstroke"],
} satisfies PresetStory;
