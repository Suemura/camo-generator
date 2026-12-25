import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "イタリア軍が 2004 年から採用した森林向けの標準迷彩。それまで使っていた複数の迷彩を置き換えた。",
    en: "The Italian military's standard woodland camouflage, adopted from 2004. It replaced several older patterns.",
  },
  trivia: {
    ja: "名前はイタリア語で「植生」に由来する。陸軍では、2025 年に発表された複数地形向けの新迷彩への切り替えが決まっている。",
    en: "The name comes from the Italian for “vegetation”. The army has announced a switch to a new multi-terrain pattern unveiled in 2025.",
  },
  sources: [camopedia("Italy")],
} satisfies PresetStory;
