import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "西ドイツ軍が 1976 年に行った迷彩服の比較試験「Truppenversuch 76」で試された 5 種類の柄の 1 つ。名前はドイツ語で「点の柄」。試験だけで終わり、採用されなかった。",
    en: "One of five patterns compared in the West German army’s 1976 uniform trials, “Truppenversuch 76”. The name is German for “dot pattern”. It was only field tested and never adopted.",
  },
  trivia: {
    ja: "同じ試験で最も評価が高かったのは「フレックターン B」で、のちに統一ドイツ軍の標準迷彩になった。",
    en: "The best-rated pattern in the same trials was “Flecktarn B”, which later became the standard camouflage of the unified German military.",
  },
  sources: [
    camopedia("Germany"),
    {
      label: "Wikipedia (de): Flecktarn (Bundeswehr)",
      url: "https://de.wikipedia.org/wiki/Flecktarn_(Bundeswehr)",
    },
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["flecktarn", "erbsenmuster44"],
} satisfies PresetStory;
