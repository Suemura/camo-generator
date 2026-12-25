import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国の Crye Precision 社が、米陸軍の研究所と協力して 2002 年に発表した迷彩。環境ごとに服を替えず、1 着で幅広い地形に対応することを目指した。",
    en: "Unveiled in 2002 by the US company Crye Precision, working with a US Army laboratory. The aim was one uniform for many kinds of terrain.",
  },
  trivia: {
    ja: "2004 年の選定では UCP に敗れたが、特殊部隊で評価され、2010 年にアフガニスタン派遣部隊向けに採用された。",
    en: "It lost out to UCP in 2004, but won favor with special operations units and was chosen in 2010 for US troops in Afghanistan.",
  },
  sources: [wikipedia("MultiCam"), camopedia("Multicam", "MultiCam"), camopedia("USA")],
  related: ["ucp", "arid_flecktarn"],
} satisfies PresetStory;
