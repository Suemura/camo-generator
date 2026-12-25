import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ソ連が 1980 年代前半の装備の近代化で導入した 3 色の柄。Camopedia は正式な生産の開始を 1984 年とするが、採用を 1981 年や 1983 年とする資料もある。初期には海軍歩兵、空挺部隊、特殊部隊（スペツナズ）の服に使われた。",
    en: "A three-color pattern introduced by the Soviet Union as it modernized its equipment in the early 1980s. Camopedia gives 1984 as the first year of official production, while other sources date its adoption to 1981 or 1983. Early issue went to naval infantry, airborne and spetsnaz troops.",
  },
  trivia: {
    ja: "TTsKO は「三色迷彩服」にあたるロシア語の略で、本来は柄ではなく服の名前。柄の正式名は見つかっておらず、開発計画の名とされる「ブタン」のほか、「バルヴィハ」、ウクライナでの「ドゥボク」（小さな樫）などの通称で呼ばれる。ただし後の 2 つは、VSR-93 の通称とする資料もある。配色の違う布も多いが、意図した違いか、布地や染料のばらつきかは分かっていない。",
    en: "TTsKO abbreviates the Russian for “three-color camouflage clothing”, so it names the garment rather than the pattern. No official pattern name has been found; nicknames include Butan, reportedly the name of the development project, Barvikha, and Dubok (“little oak”) in Ukraine, though some sources apply the last two to VSR-93. Many color variations exist, but whether they were intended or came from differences in fabric and dye is unclear.",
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
