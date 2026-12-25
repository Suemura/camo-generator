import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツで 1944 年 3 月に導入された、季節を問わず使うための迷彩。名前は「エンドウ豆の柄」の意味で、武装親衛隊の被服に使われた。",
    en: "Introduced in Germany in March 1944 for use in all seasons. The name means “pea pattern”, and it was printed for Waffen-SS clothing.",
  },
  trivia: {
    ja: "生地の種類が多く、色の違う布が数多く残っている。資料では、意図した配色違いではなく生産上のばらつきとみられている。",
    en: "It was printed on many kinds of fabric, and surviving cloth varies widely in color. That is put down to production differences rather than separate color versions.",
  },
  sources: [
    camopedia("Germany_(Third_Reich)"),
    wikipedia("German_World_War_II_camouflage_patterns"),
  ],
} satisfies PresetStory;
