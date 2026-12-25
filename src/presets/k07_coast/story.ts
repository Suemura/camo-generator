import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ベトナム人民軍が 2007 年に採用したウッドランド系の K07 を、青く色替えした迷彩。沿岸警備隊が採用し、海軍歩兵も着用した。",
    en: "A blue version of K07, the woodland-style pattern the Vietnam People’s Army adopted in 2007. The Coast Guard adopted it, and naval infantry wore it too.",
  },
  trivia: {
    ja: "元の K07 は全軍で使われ、明るい黄緑の地から「ライム・ウッドランド」とも呼ばれる。",
    en: "The original K07, worn by all branches, is sometimes nicknamed “lime woodland” after its lime green base.",
  },
  sources: [camopedia("Vietnam")],
  related: ["k17_coast"],
} satisfies PresetStory;
