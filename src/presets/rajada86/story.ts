import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ブラジル陸軍が 1980 年代から使っている迷彩。ポルトガル軍のリザードの系統にあたり、縦から斜めに流れる筆跡を重ねる。",
    en: "A camouflage used by the Brazilian Army since the 1980s. It descends from the Portuguese lizard patterns and layers strokes running from vertical to diagonal.",
  },
  trivia: {
    ja: "rajada は、ポルトガル語で縞やまだらの模様を指す呼び名。海軍と空軍は、配色の違う縦縞の迷彩を使う。",
    en: "Rajada is a Portuguese nickname for its streaked look. The navy and air force wear vertical-stripe patterns in other colors.",
  },
  sources: [
    camopedia("Brazil"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["m64pt", "lizard"],
} satisfies PresetStory;
