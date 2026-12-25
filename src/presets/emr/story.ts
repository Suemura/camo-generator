import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア軍が 2008 年に導入したデジタル迷彩。軍の各部門で共通に使う迷彩として作られ、2011 年から本格的に配備された。",
    en: "A digital pattern Russia introduced in 2008 as a common camouflage for all its armed forces. Full-scale adoption began in 2011.",
  },
  trivia: {
    ja: "EMR は「統一迷彩配色」を意味するロシア語の略。「デジタルフローラ」や「テトリス」の愛称もある。",
    en: "EMR abbreviates the Russian for “Unified Camouflage Coloration”. It is also nicknamed “digital flora” and “Tetris”.",
  },
  sources: [camopedia("Russia")],
} satisfies PresetStory;
