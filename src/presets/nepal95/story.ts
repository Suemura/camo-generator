import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "1990 年代の半ばから使われている、ネパール軍の汎用迷彩。カーキの地に黒・茶・緑の大きな塊を並べる。",
    en: "The general-purpose pattern of the Nepalese Army since the mid-1990s, with large black, brown and green shapes on khaki.",
  },
  trivia: {
    ja: "ネパール軍はこの柄を DPM と呼ぶが、同じ名前の英軍の迷彩とは関係が無い。",
    en: "The Nepalese Army calls it DPM, but it is unrelated to the British design of the same name.",
  },
  sources: [camopedia("Nepal")],
  related: ["woodland"],
} satisfies PresetStory;
