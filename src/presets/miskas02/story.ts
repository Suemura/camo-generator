import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "リトアニア軍が 2002 年に採用した森林用の 4 色迷彩。「ミシュカス」はリトアニア語で森を意味する。",
    en: "A four-color woodland pattern adopted by the Lithuanian Armed Forces in 2002. “Miškas” is Lithuanian for forest.",
  },
  trivia: {
    ja: "実物の柄には、国章にも使われている二重の十字 (ロレーヌ十字) の形が隠されている。ここでは再現していない。",
    en: "The real pattern hides a double cross (Cross of Lorraine), which also appears in the national coat of arms. It is not reproduced here.",
  },
  sources: [camopedia("Lithuania")],
  related: ["lizard_gr"],
} satisfies PresetStory;
