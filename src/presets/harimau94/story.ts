import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "マレーシア軍が 1994 年に採用した迷彩。ウッドランドの配色のまま、黒を虎の縞のような横長の形にしている。",
    en: "A camouflage adopted by the Malaysian armed forces in 1994. It keeps woodland colors but turns the black into long, tiger-like stripes.",
  },
  trivia: {
    ja: "Harimau Belang はマレー語で縞のある虎を意味する。2013 年にピクセル型の後継が公開された後も、少なくとも 2014 年までは使う部隊があった。",
    en: "Harimau Belang is Malay for a striped tiger. A pixelated successor appeared in 2013, but some units still wore this pattern until at least 2014.",
  },
  sources: [
    camopedia("Malaysia"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["woodland", "tigerstripe", "rmn_digital"],
} satisfies PresetStory;
