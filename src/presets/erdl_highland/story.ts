import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "1968 年に登場した ERDL 迷彩の茶色優勢版。東南アジアの岩がちな山岳地帯に向くとされ、「highland」と呼ばれる。",
    en: "A brown-dominant version of ERDL released in 1968. It is called “highland” for its suitability to the rocky mountains of Southeast Asia.",
  },
  trivia: {
    ja: "ERDL の生地は印刷ローラーのずれが多く、柄の縁に影のような輪郭が出たものが残っている。",
    en: "Printing rollers often slipped when ERDL fabric was made, leaving shadow-like outlines around many of the shapes.",
  },
  sources: [camopedia("USA")],
  related: ["erdl"],
} satisfies PresetStory;
