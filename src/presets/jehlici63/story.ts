import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "チェコスロバキア軍が 1963 年に採用し、1980 年代まで使った雨柄の迷彩。「イェフリチー (jehličí、針)」や「オブラキ (oblaky、雲)」と呼ばれる。",
    en: "A rain pattern introduced by the Czechoslovak Army in 1963 and used into the 1980s. It is known as “needles” (jehličí) or “clouds” (oblaky).",
  },
  trivia: {
    ja: "ポーランドの wz.58「デシュチク」を写したとみられる。線の下の水染みのような濃淡は初期の布ほどはっきりしていて、後にはほとんど見えなくなった。",
    en: "It appears to be copied from the Polish wz.58 “Deszczyk”. The water-stain underprint was more pronounced on early cloth and later all but disappeared.",
  },
  sources: [camopedia("Czechoslovakia")],
  related: ["strichtarn", "vz60"],
} satisfies PresetStory;
