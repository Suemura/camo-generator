import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海軍の特殊部隊などが砂漠で使うデジタル迷彩。海兵隊の MARPAT を基にし、2010 年に海軍の作業服 Type II として採用された。",
    en: "A digital desert pattern for US Navy special operations and similar units. Derived from MARPAT, it was adopted in 2010 as the Navy Working Uniform Type II.",
  },
  trivia: {
    ja: "AOR は「担当区域 (Area of Responsibility)」の略。海軍全体には行き渡らず、着用は特殊部隊などに限られる。",
    en: "AOR stands for “Area of Responsibility”. It was never issued Navy-wide; only specialized units wear it.",
  },
  sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  related: ["marpat_desert"],
} satisfies PresetStory;
