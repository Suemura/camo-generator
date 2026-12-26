import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国の Digital Concealment Systems 社が 2009 年 11 月に公開した商用迷彩。四角い画素の代わりに、不定形の小片で濃淡を作る。AU は Arid / Urban（乾燥地・市街）の略。",
    en: "A commercial pattern unveiled by Digital Concealment Systems of the US in November 2009. It builds shading from irregular flakes instead of square pixels. AU stands for Arid / Urban.",
  },
  trivia: {
    ja: "一度は後継のシリーズに置き換えられたが、要望を受けて再び販売された。",
    en: "It was once replaced by a later series, then brought back by popular demand.",
  },
  sources: [
    camopedia("Commercial_Camouflage_Patterns"),
    {
      label: "Soldier Systems: A-TACS Revealed",
      url: "https://soldiersystems.net/2009/11/05/a-tacs-revealed/",
    },
    { label: "A-TACS: AU Returns", url: "https://www.a-tacs.com/blog-post/a-tacs-au-returns/" },
  ],
  related: ["multicam", "ucp"],
} satisfies PresetStory;
