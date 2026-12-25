import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米陸軍が UCP に代えて 2015 年に採用した、現行の標準迷彩。幅広い環境で使えるよう、マルチカムの前身「スコーピオン」を改良した。",
    en: "The US Army's current standard, adopted in 2015 to replace UCP. It refines “Scorpion”, the forerunner of MultiCam, for use across many environments.",
  },
  trivia: {
    ja: "マルチカムの採用は使用料の問題で見送られたとされ、軍が権利を持つこちらが選ばれた。見た目はよく似ているが、縦の茎のような柄がない。",
    en: "MultiCam was reportedly passed over because of licensing fees, so the Army chose a design it owns. The two look alike, but OCP lacks MultiCam's vertical elements.",
  },
  sources: [wikipedia("Operational_Camouflage_Pattern"), camopedia("USA")],
  related: ["ucp", "multicam"],
} satisfies PresetStory;
