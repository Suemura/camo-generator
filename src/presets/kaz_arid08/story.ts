import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "カザフスタン軍が 2008〜09 年ごろから使っている、乾燥地用のデジタル迷彩。灰と緑とタンの細かい角片を、横縞のように流している。",
    en: "A digital pattern for arid terrain used by Kazakhstan since around 2008–09, with fine pixels of grey, green and tan in horizontal drifts.",
  },
  trivia: {
    ja: "暗い灰の割合が多く、離れて見ると砂色よりも灰色に見える。",
    en: "Dark grey covers so much of it that from a distance it reads as grey rather than sand.",
  },
  sources: [camopedia("Kazakhstan")],
} satisfies PresetStory;
