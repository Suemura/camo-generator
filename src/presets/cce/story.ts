import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランス軍が 1990 年代初めに採用した、ヨーロッパの森林向け迷彩。CCE は「中央ヨーロッパ迷彩」の略。",
    en: "Adopted by the French military in the early 1990s for European woodland. CCE stands for “Camouflage Centre Europe”.",
  },
  trivia: {
    ja: "配色は米軍の M81 ウッドランドに近いが、柄はフランスらしい太い横縞ぎみに作られている。",
    en: "Its colors are close to the US M81 Woodland, but the shapes keep a heavier, more striped French look.",
  },
  sources: [camopedia("France"), wikipedia("Lizard_(camouflage)")],
  related: ["woodland"],
} satisfies PresetStory;
