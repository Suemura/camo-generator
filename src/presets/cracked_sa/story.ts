import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "サウジアラビア内務省の「ムジャヒディン」部隊が 2016 年まで着た砂漠迷彩。いつ使い始めたかは、確かめた資料に書かれていない。",
    en: "A desert camouflage worn until 2016 by the Mujahideen Force of the Saudi Ministry of Interior. The source consulted does not say when it was introduced.",
  },
  trivia: {
    ja: "「クラックドアース (cracked earth、ひび割れた大地)」は通称で、日に焼けた涸れ谷 (ワジ) の地面に走る黒いひびに似ることから付いた。後継は、砂色の地に大きな黒い刷毛跡の柄。",
    en: "“Cracked earth” is a nickname, for its resemblance to the dark cracks in the sun-baked ground of the region’s wadis. Its successor has large black brush strokes on sand.",
  },
  sources: [camopedia("Saudi_Arabia")],
  related: ["borderguard_sa"],
} satisfies PresetStory;
