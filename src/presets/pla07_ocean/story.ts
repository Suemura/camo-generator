import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国海軍の艦艇乗員と海軍陸戦隊に向けた、07 式迷彩の青色版。2007 年に、それまでの青いウッドランド系の迷彩に代わって導入された。",
    en: "The blue version of Type 07 for Chinese naval crews and marines. In 2007 it replaced an earlier blue woodland-style pattern.",
  },
  trivia: {
    ja: "中国の海軍陸戦隊は 1990 年代から青い迷彩を使っており、色は 07 式でも引き継がれた。",
    en: "Chinese marines had worn blue camouflage since the 1990s, and Type 07 kept the color.",
  },
  sources: [camopedia("China")],
  related: ["pla07"],
} satisfies PresetStory;
