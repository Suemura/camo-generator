import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "イタリア海軍のサン・マルコ海兵部隊が、1929 年の図案をもとにした迷彩の後継として使い始めた独自の迷彩。スプレーで吹き付けたような縁が目印になる。",
    en: "The San Marco marines of the Italian Navy adopted this design of their own to follow a camouflage derived from the 1929 pattern. Its mark is edges that look sprayed on.",
  },
  trivia: {
    ja: "導入の時期は 1980 年代末とも 1992 年ともいわれ、資料で分かれる。砂漠向けの配色も試されたが、正式には採用されなかった。",
    en: "Sources date its introduction anywhere from the late 1980s to 1992. A desert version was tried but never formally adopted.",
  },
  sources: [
    camopedia("Italy"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["telo_mimetico", "vegetato"],
} satisfies PresetStory;
