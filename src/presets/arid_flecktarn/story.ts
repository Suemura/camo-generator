import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツの用品メーカー Mil-Tec が 2013 年に発売した商用迷彩。フレックターンの柄に、マルチカムに似た乾燥地向けの配色を組み合わせた。",
    en: "A commercial pattern released in 2013 by the German brand Mil-Tec. It pairs Flecktarn shapes with dry-terrain colors resembling MultiCam.",
  },
  trivia: {
    ja: "軍の採用例は知られていない。軍用迷彩を基に、民間向けに作られた配色の一つ。",
    en: "No military is known to have adopted it. It is a civilian-market colorway of a military design.",
  },
  sources: [wikipedia("Flecktarn")],
  related: ["flecktarn"],
} satisfies PresetStory;
