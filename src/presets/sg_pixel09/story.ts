import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "シンガポール軍が 2009 年に導入したピクセル迷彩。1980 年代から使ってきた葉柄の迷彩を置き換えた。",
    en: "A pixelated pattern introduced by the Singapore Armed Forces in 2009, replacing the leaf pattern in use since the 1980s.",
  },
  trivia: {
    ja: "2012 年には、同じ図案を灰色や青に塗り替えた海軍型と空軍型が公開された。",
    en: "In 2012 the navy and air force revealed versions of the same design recolored in grey and blue.",
  },
  sources: [
    camopedia("Singapore"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
} satisfies PresetStory;
