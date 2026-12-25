import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国軍が 2003 年ごろに導入した高原向けの迷彩。ドイツのフレックターンの柄を茶色中心に塗り替えたもので、チベットや内モンゴルなどの部隊が使った。",
    en: "A plateau pattern the Chinese military introduced around 2003. It recolors German Flecktarn in browns and was used by units in Tibet, Inner Mongolia and elsewhere.",
  },
  trivia: {
    ja: "「Tibetarn」は収集家が付けた愛称で、中国での呼び名は「03 式高原迷彩」とされる。2007 年以降、07 式の砂漠版に置き換えられた。",
    en: "“Tibetarn” is a collectors' nickname; the design is known as the Type 03 Plateau pattern. The Type 07 arid version replaced it from 2007.",
  },
  sources: [camopedia("China"), wikipedia("Flecktarn")],
  related: ["flecktarn", "pla07_arid"],
} satisfies PresetStory;
