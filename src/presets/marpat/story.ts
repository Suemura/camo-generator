import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海兵隊が 2002 年に正式導入した、森林向けのデジタル迷彩。細かな四角の集まりで、自然の中のまだらな質感や曖昧な境界をまねる。",
    en: "A digital woodland pattern the US Marine Corps introduced in 2002. Small rectangles imitate the dappled textures and rough edges found in nature.",
  },
  trivia: {
    ja: "隠れるだけでなく「海兵隊だと一目で分かる」ことも狙いだった。柄の中には海兵隊の小さな紋章が入っている。",
    en: "Besides concealment, it was meant to make Marines instantly recognizable. A tiny Marine Corps emblem is hidden in the pattern.",
  },
  sources: [wikipedia("MARPAT"), camopedia("USA")],
  related: ["brushstroke", "tigerstripe"],
} satisfies PresetStory;
