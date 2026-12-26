import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "台湾の海軍陸戦隊が、長く使ってきた虎縞の迷彩をピクセルで描き直した迷彩。2017 年 5 月に公開された。",
    en: "The Republic of China Marine Corps' tiger stripe, redrawn in pixels after decades of service. It was unveiled in May 2017.",
  },
  trivia: {
    ja: "虎縞は陸戦隊の象徴とされ、陸軍などと共通の迷彩に統一せず、専用の図案として残された。",
    en: "Tiger stripes are seen as a symbol of the marines, so the corps kept a pattern of its own instead of sharing the army's.",
  },
  sources: [
    camopedia("Taiwan"),
    {
      label: "自由時報 (2017-05-17)",
      url: "https://news.ltn.com.tw/news/politics/breakingnews/2070077",
    },
    {
      label: "中時新聞網 (2017-05-17)",
      url: "https://www.chinatimes.com/realtimenews/20170517002951-260417",
    },
  ],
  related: ["tigerstripe", "abu"],
} satisfies PresetStory;
