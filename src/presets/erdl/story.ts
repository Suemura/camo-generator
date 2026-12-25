import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米陸軍の工兵研究開発所 (ERDL) が 1948 年に設計したジャングル迷彩。長く眠っていたが、1967 年からベトナムの偵察部隊や特殊部隊で使われた。",
    en: "A jungle pattern designed in 1948 by the US Army's Engineer Research and Development Laboratory. Shelved for years, it reached reconnaissance and Special Forces units in Vietnam from 1967.",
  },
  trivia: {
    ja: "緑の濃い低地に向くことから、緑の多い版は「lowland」と呼ばれる。兵士の間では「リーフ」や「フラワーパワー」の愛称もあった。",
    en: "The green-dominant version is called “lowland” because it suits lush low country. Troops also nicknamed it “leaf” and even “flower power”.",
  },
  sources: [camopedia("USA")],
  related: ["woodland"],
} satisfies PresetStory;
