import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ローデシア (現ジンバブエ) の治安部隊が 1960 年代半ばから使った迷彩。アフリカの低木地帯に合わせ、砂色の地に緑と茶の太い筆跡を重ねた。",
    en: "Used by the security forces of Rhodesia (now Zimbabwe) from the mid-1960s. Broad green and brown strokes on a sandy base suit the African bush.",
  },
  trivia: {
    ja: "デザインしたのは、現地の繊維会社に勤めていたディ・キャメロンとされる。米海兵隊が MARPAT を開発する際にも、ローデシアの迷彩が参考候補に残った。",
    en: "It is credited to Di Cameron of a local textile company. A Rhodesian design was also among the samples shortlisted when the US Marines developed MARPAT.",
  },
  sources: [camopedia("Rhodesia"), wikipedia("Rhodesian_Brushstroke"), wikipedia("MARPAT")],
} satisfies PresetStory;
