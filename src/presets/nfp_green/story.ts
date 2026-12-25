import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オランダ応用科学研究機構（TNO）と国防省が共同で開発した迷彩。それまで軍が使っていた複数の迷彩を置き換えるために作られ、グリーンはヨーロッパの森林と市街地を想定する。",
    en: "Developed by the research organisation TNO and the Dutch Ministry of Defence to replace the various patterns the Dutch military had been using. The green version is meant for woods and urban areas in Europe.",
  },
  trivia: {
    ja: "NFP は「Netherlands Fractal Pattern」の略。さまざまな土地の背景写真をもとに設計され、開発には 10 年以上かかった。他国の迷彩と見分けがつくことも、選定の条件だった。",
    en: "NFP stands for “Netherlands Fractal Pattern”. It was designed from photographs of many kinds of terrain and took more than ten years to develop. Being distinct from other countries' patterns was one of the selection criteria.",
  },
  sources: [wikipedia("Netherlands_Fractal_Pattern")],
} satisfies PresetStory;
