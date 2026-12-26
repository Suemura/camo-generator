import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ハンガリーの労働者民兵（Munkásőrség）がスモックとズボンに使った「葉柄（levélmintás）」の、2 番目の図案の緑版。1970 年代から 1980 年代にかけて着用された。正確な導入年は資料では確認できない。",
    en: "The green version of the second Hungarian “leaf pattern” (levélmintás), used for the smocks and trousers of the Workers’ Militia (Munkásőrség). It was worn from the 1970s into the 1980s; the sources do not give an exact year of introduction.",
  },
  trivia: {
    ja: "同じ図案の茶版は、テントを兼ねるポンチョに使われた。1953 年頃の開発とされる 1 番目の葉柄は、これとは別の図案。",
    en: "A brown version of the same design was used for ponchos that doubled as tents. The first leaf pattern, said to date from around 1953, is a different design.",
  },
  sources: [
    camopedia("Hungary"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["flachentarn58", "m2015hu"],
} satisfies PresetStory;
