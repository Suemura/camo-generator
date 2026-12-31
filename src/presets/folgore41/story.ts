import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "北アフリカで戦ったイタリア空軍のマッキ C.202 フォルゴーレなどに塗られた迷彩。1941 年 7 月に定められた色の、淡い砂色に濃いオリーブ緑を吹き付けた。",
    en: "Worn by Italian fighters such as the Macchi C.202 Folgore in North Africa. Dark olive green was sprayed over a light sand, both from the color chart ordered in July 1941.",
  },
  trivia: {
    ja: "マッキ製の戦闘機には、塊の代わりに緑の輪を描いた「スモークリング」と呼ばれる塗装もある。",
    en: "Macchi-built fighters also wore a version with green rings instead of blobs, known as “smoke rings”.",
  },
  sources: [
    {
      label: "Stormo! Color Guide",
      url: "https://www.stormomagazine.com/RegiaAeronauticaColorsinWWII_3a.htm",
    },
    wikipedia("Macchi_C.202_Folgore"),
  ],
  related: ["telo_mimetico"],
} satisfies PresetStory;
