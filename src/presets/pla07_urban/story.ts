import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国軍が 2007 年から導入した 07 式迷彩のうち、市街地向けとされる青灰色の版。主に空軍と、その空挺部隊が使った。",
    en: "The blue-grey “urban” version of Type 07, the camouflage family China introduced from 2007, used mainly by the air force and its airborne troops.",
  },
  trivia: {
    ja: "名前は「城市 (都市)」迷彩だが、使う部隊から「空軍迷彩」とも呼ばれる。",
    en: "Though officially “urban”, it is unofficially known as “air force camouflage” after its users.",
  },
  sources: [camopedia("China")],
  related: ["pla07", "pla07_ocean"],
} satisfies PresetStory;
