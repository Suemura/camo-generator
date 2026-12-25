import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア軍の標準迷彩 EMR を、砂漠向けの色に変えた版。2016 年に、シリア派遣部隊の着用が報じられた。",
    en: "A desert colorway of EMR, Russia's standard camouflage. In 2016, Russian troops in Syria were reported to be wearing it.",
  },
  trivia: {
    ja: "EMR は、色を変えるだけでさまざまな地形に対応できるように設計された。ほかに冬用や市街地用もある。",
    en: "EMR was designed so that changing the colors adapts it to different terrain. Winter and urban versions also exist.",
  },
  sources: [wikipedia("EMR_camouflage"), camopedia("Russia")],
  related: ["emr"],
} satisfies PresetStory;
