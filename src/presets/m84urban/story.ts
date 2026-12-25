import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "デンマークの M/84 を白・灰・黒の市街地風にした商用の配色。軍の制式迷彩ではなく、民間向けに作られた。",
    en: "A commercial colorway that turns the Danish M/84 into urban greys. It was made for the civilian market, not as military issue.",
  },
  trivia: {
    ja: "発売元や登場時期を示す確かな資料は見つかっておらず、このアプリでの年代は仮の分類。",
    en: "We found no reliable source for who first sold it or when, so the era shown here is provisional.",
  },
  sources: [wikipedia("M84_camouflage_pattern")],
  related: ["m84"],
} satisfies PresetStory;
