import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストラリア軍がイラクなど乾燥地への派遣で使った、DPCU の砂漠用の配色。黄みの砂色の地に灰・藤色・赤茶の斑点を置くこの版は、2003 年に承認された。",
    en: "A desert version of the DPCU, worn by Australian forces deployed to Iraq and other arid regions. This color scheme, with grey, mauve and red-brown spots on yellowish sand, was approved in 2003.",
  },
  trivia: {
    ja: "これは 3 番目の版。2001 年頃の最初の版は急ごしらえで、図案の 3 分の 1 が欠けた 3 色だった。アフガニスタンの地形には色が明るすぎ、翌年に 5 色の版へ替わった。2010 年に引退した。",
    en: "This is the third version. The first, from about 2001, was rushed out in three colors with a third of the design missing. It proved too light for the terrain in Afghanistan and gave way to a five-color version a year later. The design was retired in 2010.",
  },
  sources: [camopedia("Australia"), wikipedia("Disruptive_Pattern_Camouflage_Uniform")],
  related: ["auscam"],
} satisfies PresetStory;
