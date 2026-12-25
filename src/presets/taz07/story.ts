import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スイス軍が国外の乾燥地での任務のために作った、TAZ 90 の配色違い。登場は 2007〜2008 年ごろとされる。",
    en: "A recolored TAZ 90 made for Swiss missions abroad in arid terrain. It is dated to around 2007–2008.",
  },
  trivia: {
    ja: "TAZ 90 の 4 色がすべて置き換わっている。黒は赤茶に、茶はタンに、緑は淡い緑に、カーキは砂色になった。",
    en: "All four TAZ 90 colors were swapped: black for red-brown, brown for tan, green for pale green, and khaki for sand.",
  },
  sources: [
    {
      label: "kamouflage.net: Swiss desert camouflage",
      url: "https://web.archive.org/web/20140317232629/http://www.kamouflage.net/camouflage/00292.php",
    },
    wikipedia("TAZ_90"),
    camopedia("Switzerland"),
  ],
  related: ["taz90"],
} satisfies PresetStory;
