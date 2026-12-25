import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "デンマーク軍が 1984 年に採用した、自国の森林向け迷彩。ドイツのフレックターンの柄を使い、色を 5 色から 3 色に減らした。",
    en: "Adopted by the Danish military in 1984 for the country's own woodland. It uses the German Flecktarn shapes but cuts the colors from five to three.",
  },
  trivia: {
    ja: "本家ドイツが正式採用する前に、デンマークが先に標準の迷彩にした。後継はマルチカム系の M/11。",
    en: "Denmark made it standard before Germany formally adopted the original. It was succeeded by M/11, the Danish version of MultiCam.",
  },
  sources: [wikipedia("M84_camouflage_pattern"), camopedia("M/84")],
  related: ["flecktarn"],
} satisfies PresetStory;
