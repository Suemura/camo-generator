import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ウクライナ海軍が採用した青いピクセル迷彩。陸軍の MM-14 を青くしたものとされ、2017 年に初めて確認された。",
    en: "A blue pixel camouflage adopted by the Ukrainian Navy. It is described as a recolored version of the Army’s MM-14 and was first seen in 2017.",
  },
  trivia: {
    ja: "写真で見ると、最も暗い色の面積は陸軍の MM-14 よりかなり広い。Wikimedia Commons では「MM-16F」の名で分類されている。",
    en: "In photographs the darkest color covers far more area than in the Army’s MM-14. Wikimedia Commons files it under the name “MM-16F”.",
  },
  sources: [
    camopedia("Ukraine"),
    {
      label: "Wikimedia Commons: MM-16F",
      url: "https://commons.wikimedia.org/wiki/Category:MM-16F",
    },
  ],
  related: ["mm14"],
} satisfies PresetStory;
