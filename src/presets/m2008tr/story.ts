import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "トルコ軍が 2008 年に導入した迷彩で、「nano」とも呼ばれる。緑・カーキ・赤褐色の横長の塊が並ぶ乾燥地向けの配色で、2019 年ごろまで使われたとされる。",
    en: "A pattern introduced by the Turkish Armed Forces in 2008, also nicknamed “nano”. Its arid colorway combines horizontal shapes in green, khaki and reddish brown, and it is said to have been worn until about 2019.",
  },
  trivia: {
    ja: "報道では、TÜBİTAK（トルコ科学技術研究機構）が宇宙から 7 つの地域を撮影し、スイスの生地会社がその写真をもとに柄を起こしたという。TÜBİTAK の開発とだけ記す資料もある。",
    en: "According to press reports, TÜBİTAK, Turkey’s scientific research council, photographed seven regions from space and a Swiss textile company drew the pattern from those images. Some sources simply credit its development to TÜBİTAK.",
  },
  sources: [
    camopedia("Turkey"),
    {
      label: "Milliyet (2008): TSK'ya nano teknolojiyle üretilen yeni kamuflaj kıyafeti",
      url: "https://www.milliyet.com.tr/gundem/tskya-nano-teknoljiyle-uretilen-yeni-kamuflaj-kiyafeti-874870",
    },
    {
      label: "Hürriyet (2005): En şık bizim ordu olsun istedim",
      url: "https://www.hurriyet.com.tr/kelebek/en-sik-bizim-ordu-olsun-istedim-38771899",
    },
  ],
} satisfies PresetStory;
