import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア軍が 1990 年代に広く使った 3 色迷彩。1991 年ごろに空挺軍などから配備が始まり、1994 年までに地上部隊の多くへ行き渡ったとされる。",
    en: "A three-color camouflage worn widely by the Russian armed forces in the 1990s. It is said to have reached units such as the Airborne Forces around 1991 and most ground units by 1994.",
  },
  trivia: {
    ja: "「VSR-93」は制式名ではなく、研究書から広まった呼び名とされる。ロシアでは縦向きの模様から「ヴェルチカルカ（縦柄）」とも呼ばれ、1998 年に模様が横向きのフローラが導入されて姿を消していった。",
    en: "“VSR-93” is reportedly not an official name but one popularized by a reference book. Russians also called it “vertikalka” for its vertical shapes. It declined after Flora, whose shapes run horizontally, arrived in 1998.",
  },
  sources: [
    camopedia("Russia"),
    {
      label: "Wikipedia (ru): Флора (камуфляж)",
      url: "https://ru.wikipedia.org/wiki/Флора_(камуфляж)",
    },
  ],
  related: ["emr"],
} satisfies PresetStory;
