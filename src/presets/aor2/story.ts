import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海軍が森林などの緑の多い環境向けに採用したデジタル迷彩。2010 年に特殊部隊などで使われ始め、2019 年に海軍全体の標準作業服になった。",
    en: "A US Navy digital pattern for greener, temperate environments. First used by special operations units in 2010, it became the standard working uniform for the whole Navy in 2019.",
  },
  trivia: {
    ja: "基になった海兵隊の MARPAT は柄が横向きだが、こちらは縦向きに並ぶ。",
    en: "The MARPAT woodland pattern it derives from runs horizontally; this one runs vertically.",
  },
  sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  related: ["marpat", "aor1"],
} satisfies PresetStory;
