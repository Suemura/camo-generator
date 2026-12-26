import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランス陸軍の山岳歩兵旅団が使う雪上用の迷彩。2022 年 3 月の NATO 演習 Brilliant Jump で初めて確認された。ZE は「積雪地帯 (Zone Enneigée)」の略。",
    en: "A snow pattern used by the French Army's Mountain Infantry Brigade, first seen in March 2022 during the NATO exercise Brilliant Jump. ZE stands for “Zone Enneigée”, or snow-covered zone.",
  },
  trivia: {
    ja: "柄は森林用の CCE と同じで、色だけが違う。布の写真を 180 度回して CCE に重ねると輪郭がそろい、CCE の黒い枝が緑に、明るいカーキが白に置き換わっている。",
    en: "The shapes are those of the woodland CCE; only the colors differ. Rotate a photo of the cloth by 180 degrees and the outlines line up, with CCE's black branches turned green and its light khaki turned white.",
  },
  sources: [
    camopedia("France"),
    {
      label: "Wikimedia Commons: Bariolage Centre-Europe",
      url: "https://commons.wikimedia.org/wiki/File:Bariolage_Centre-Europe.png",
    },
  ],
  related: ["cce"],
} satisfies PresetStory;
