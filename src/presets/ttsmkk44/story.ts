import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ソ連が第二次世界大戦中の 1944 年に採用した 3 色の迷彩服の柄。戦中から 1950 年代にかけて、主に偵察・狙撃・国境警備の部隊が使ったとされる。ただし、戦場で実際に使われたかは不明とする資料もある。",
    en: "The pattern of a three-color camouflage suit introduced by the Soviet Union in 1944, during the Second World War. It is said to have been used mainly by reconnaissance, sniper and border units into the 1950s, though one source considers its wartime field use uncertain.",
  },
  trivia: {
    ja: "TTsMKK は「三色迷彩服」にあたるロシア語の略で、本来は柄ではなく服の名前。ドイツ軍の赤外線暗視装置への対策だったという説もあるが、確認されていない。",
    en: "TTsMKK abbreviates the Russian for “three-color camouflage suit”, so it names the garment rather than the pattern. One unconfirmed theory says it was meant to counter German infrared night vision.",
  },
  sources: [
    camopedia("USSR"),
    {
      label: "MegaCamo: Soviet and Russian Camouflage Nomenclature",
      url: "https://megacamo.com/russian-camouflage-nomenclature/",
    },
  ],
  related: ["berezka"],
} satisfies PresetStory;
