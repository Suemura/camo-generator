import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア軍の標準迷彩 EMR を、雪原向けの白と灰に変えた版。北極圏に置かれた第 200 独立自動車化狙撃旅団と第 80 独立旅団で主に使われたとされる。導入年は資料に無く、ここでは EMR の本格配備 (2011 年〜) に合わせて 2010 年代としている。",
    en: "A white and grey version of EMR, Russia's standard camouflage, for snow. It is said to have been used mainly by two Arctic units, the 200th Independent Motor Rifle Brigade and the 80th Independent Brigade. The sources give no introduction date; it is listed under the 2010s because full-scale EMR adoption began in 2011.",
  },
  trivia: {
    ja: "図案は夏用の EMR と同じ。布の写真を重ねると、夏用で黒い部分は暗い灰にならず、白い地に戻っている。",
    en: "The drawing is the same as summer EMR. Overlaying a photo of the cloth shows that the parts printed black in summer are not dark grey here but revert to the white ground.",
  },
  sources: [camopedia("Russia"), wikipedia("EMR_camouflage")],
  related: ["emr", "emr_desert"],
} satisfies PresetStory;
