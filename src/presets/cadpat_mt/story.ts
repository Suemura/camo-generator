import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "カナダ軍が温帯林型と乾燥地型の CADPAT を置き換えるために選んだ、多地形向けの版。2021 年に発表され、2024 年 2 月から新しい戦闘服とともに支給が始まった。",
    en: "The multi-terrain version Canada chose to replace both the temperate woodland and arid CADPAT patterns. It was announced in 2021, and issue began with a new combat uniform in February 2024.",
  },
  trivia: {
    ja: "国防省の研究機関 DRDC が、専用のソフトウェアを使って開発に協力した。2019 年にはペタワワ基地で、配色の異なる試作版が試験された。",
    en: "Canada’s defence research agency, DRDC, helped develop it using specialized software. A trial version with a different palette was tested at Petawawa in 2019.",
  },
  sources: [wikipedia("CADPAT"), camopedia("Canada")],
  related: ["cadpat", "cadpat_ar"],
} satisfies PresetStory;
