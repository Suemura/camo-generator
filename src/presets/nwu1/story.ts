import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海軍が 2008 年末から 2019 年まで使った作業服の柄。身を隠すためではなく、ペンキや油の汚れを目立たせず、海軍らしさを出すのが目的だった。",
    en: "The US Navy's working uniform pattern from late 2008 to 2019. It was not meant to hide anyone, but to mask paint and oil stains and give the Navy its own look.",
  },
  trivia: {
    ja: "愛称は「ブルーベリー」。艦上で着るには燃えにくさが足りなかった。陸上でも青い柄が戦術的な環境に向かず、緑の AOR2 柄に統一された。",
    en: "Nicknamed “blueberries”, it lacked the flame resistance needed aboard ship, and its blue pattern did not suit tactical settings ashore, where the green AOR2 uniform took over.",
  },
  sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  related: ["ucp", "aor2"],
} satisfies PresetStory;
