import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "西ドイツ軍が 1976 年の試験で選び、1990 年前後に標準採用したヨーロッパの森林向け迷彩。小さな斑点の重なりで、色の境目をぼかす。",
    en: "Selected in West German trials in 1976 and made standard around 1990 for European woodland. Overlapping small spots blur the edges between colors.",
  },
  trivia: {
    ja: "名前はドイツ語の「斑点 (Fleck)」と「偽装 (Tarnung)」から。デンマークや日本など、各国の迷彩の手本にもなった。",
    en: "The name joins the German words for “spot” (Fleck) and “camouflage” (Tarnung). It inspired patterns in Denmark, Japan and elsewhere.",
  },
  sources: [camopedia("Flecktarn"), camopedia("Germany")],
  related: ["jgsdf2", "emr"],
} satisfies PresetStory;
