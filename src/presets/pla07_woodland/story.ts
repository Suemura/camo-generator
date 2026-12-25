import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国軍が 2007 年から導入した 07 式迷彩のうち、緑の濃い林地向けの版。戦略ミサイル部隊の一部が着用した。",
    en: "The green woodland version of Type 07, the camouflage family China introduced from 2007. It was worn by some strategic rocket units.",
  },
  trivia: {
    ja: "布の写真を比べると、柄の形は汎用型ではなく海洋型と重なる (このアプリの制作時の照合による)。",
    en: "Comparing fabric photos while making this app, we found that its shapes match the ocean version, not the universal one.",
  },
  sources: [camopedia("China")],
  related: ["pla07", "pla07_ocean"],
} satisfies PresetStory;
