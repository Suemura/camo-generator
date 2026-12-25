import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国軍の 07 式迷彩のうち、砂漠や乾いた山岳地帯の部隊に向けた茶色の版。2007 年に登場した。",
    en: "The brown version of China's Type 07 camouflage, for troops in deserts and dry mountains. It appeared in 2007.",
  },
  trivia: {
    ja: "「ゴビ砂漠」迷彩とも呼ばれる。2009 年の建国 60 周年パレードでは特殊部隊が着て行進した。",
    en: "Often called the “Gobi desert” pattern, it was worn by special forces marching in the 60th National Day parade in 2009.",
  },
  sources: [camopedia("China"), wikipedia("Flecktarn")],
  related: ["pla07"],
} satisfies PresetStory;
