import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "カナダ軍が 1990 年代後半に採用した温帯林向けの迷彩。コンピューターで作られ、実戦部隊に採用された世界初のデジタル迷彩とされる。",
    en: "Adopted by the Canadian military in the late 1990s for temperate woodland. Computer-generated, it is regarded as the first digital camouflage adopted for operational use.",
  },
  trivia: {
    ja: "米海兵隊の MARPAT はこれを基に開発された。カナダの兵士の間では「レリッシュ (ピクルスの薬味)」とも呼ばれる。",
    en: "The US Marines based MARPAT on it. Some Canadian soldiers call it “relish”.",
  },
  sources: [wikipedia("CADPAT"), camopedia("Canada")],
  related: ["marpat"],
} satisfies PresetStory;
