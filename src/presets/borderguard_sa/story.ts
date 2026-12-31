import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "サウジアラビア内務省の国境警備隊が長く着てきた、灰色を基調にした 6 色デザートの配色違い。1990 年代から何種類か作られている。",
    en: "A grey-dominant variant of the six-color desert pattern, long worn by the Border Guards of the Saudi Ministry of Interior. Variations have been made since the 1990s.",
  },
  trivia: {
    ja: "中古品に付いた肩章のせいで、収集家の間ではサウジ海兵隊のものとされることが多い。元の 6 色デザートは米軍の「チョコレートチップ」。",
    en: "Collectors often attribute it to the Saudi Marines because of the shoulder insignia on surplus examples. The original six-color desert is the US “chocolate chip”.",
  },
  sources: [camopedia("Saudi_Arabia")],
  related: ["dbdu"],
} satisfies PresetStory;
