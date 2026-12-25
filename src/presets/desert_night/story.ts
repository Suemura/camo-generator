import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米軍が 1980 年代に支給した、夜の砂漠専用の迷彩。ソ連製の暗視装置に映りにくくするための格子柄で、防寒を兼ねて昼用の迷彩服の上に着た。",
    en: "A US pattern issued in the 1980s solely for desert nights. The grid was meant to confuse Soviet night vision devices, and the garments were worn over daytime uniforms for warmth.",
  },
  trivia: {
    ja: "暗視装置の進歩に追い越され、湾岸戦争中の海兵隊の試験では、昼用の砂漠迷彩より見つかりやすいという結果が出た。",
    en: "Night vision soon outpaced it: in a Marine test during the Gulf War, it was less effective than the daytime desert uniform.",
  },
  sources: [wikipedia("Desert_Night_Camouflage"), camopedia("USA")],
  related: ["dbdu"],
} satisfies PresetStory;
