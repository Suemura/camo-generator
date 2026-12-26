import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "カナダ軍のデジタル迷彩 CADPAT の、雪原や雪の残る森に向けた版。それまでの真っ白な冬季用外衣を改良するものとして導入された。導入年は確認できていない。",
    en: "The version of Canada's CADPAT digital camouflage for snowfields and snowy woodland, introduced as an upgrade to plain winter whites. The year of introduction is unconfirmed.",
  },
  trivia: {
    ja: "呼び名は資料で異なる。Wikipedia は「冬季作戦」の WO、Camopedia は「冬季・北極」の WA とする。",
    en: "Sources disagree on its name: Wikipedia calls it WO, for winter operations, while Camopedia uses WA, for winter/arctic.",
  },
  sources: [wikipedia("CADPAT"), camopedia("Canada")],
  related: ["cadpat", "cadpat_ar"],
} satisfies PresetStory;
