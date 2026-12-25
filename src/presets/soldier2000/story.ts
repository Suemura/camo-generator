import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "南アフリカ国防軍の迷彩。国内のさまざまな地形と季節で使えることを目指し、科学産業研究評議会 (CSIR) が開発した。1994 年に大規模な支給が始まった。",
    en: "The camouflage of the South African National Defence Force, developed by the CSIR research council to work across the country's varied terrain and seasons. Large-scale issue began in 1994.",
  },
  trivia: {
    ja: "それまでの制服は「ニュートリア」と呼ばれる茶色の無地で、この迷彩も茶を地色にしている。2022 年に発表された新しい作戦用の迷彩は、別の図案。",
    en: "It replaced a plain brown uniform known as “nutria”, and keeps brown as its base color. The new operational camouflage announced in 2022 is a different design.",
  },
  sources: [wikipedia("Soldier_2000"), camopedia("South_Africa")],
} satisfies PresetStory;
