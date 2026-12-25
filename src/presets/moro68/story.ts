import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ポーランド人民軍が 1968 年に導入し、1980 年代末まで使った柄の陸軍版。灰緑の地に虫のような短い線が並び、空軍・海軍や警察には線の色を変えた版があった。",
    en: "The army version of a pattern the Polish People's Army introduced in 1968 and wore until the late 1980s. Worm-like marks cover a grey-green ground; the air force, navy, and police had versions with marks in other colors.",
  },
  trivia: {
    ja: "ポーランドでは「モロ」が迷彩服全般を指す言葉としても広まった。名前の由来は、作業・保護服を意味する語の略とも、布地の名「モーラ」とも言われ、定まっていない。",
    en: "In Poland “moro” also became an everyday word for any camouflage clothing. Its origin is unsettled: some trace it to an abbreviation for work and protective clothing, others to a cloth called “mora”.",
  },
  sources: [
    wikipedia("Wz._68_Moro"),
    camopedia("Poland"),
    {
      label: "Spider's Web: Moro, czyli legendarny kamuflaż polskiego wojska",
      url: "https://spidersweb.pl/2022/10/moro-kamuflaz-polskiego-wojska.html",
    },
  ],
} satisfies PresetStory;
