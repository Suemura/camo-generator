import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "東ドイツの国家人民軍と内務省が 1950 年代後半から使った迷彩。採用年は 1956 年とする資料と 1958 年とする資料がある。1965 年からシュトリヒタルンへ置き換えられ、生地の生産は 1967 年に終わった。",
    en: "Used by East Germany’s National People’s Army and Interior Ministry from the late 1950s. Sources give either 1956 or 1958 as the year of adoption. Strichtarn began to replace it in 1965, and production of the fabric ended in 1967.",
  },
  trivia: {
    ja: "兵士の間では「ブルーメンタルン（花の迷彩）」、ほかに「ジャガイモ柄」とも呼ばれた。第二次大戦期の武装親衛隊の「オークの葉」柄を下敷きにしたとされる。",
    en: "Soldiers called it “Blumentarn” (flower camouflage), and it is also known as the “potato pattern”. It is said to derive from the Waffen-SS “oak leaf” pattern of World War II.",
  },
  sources: [
    { label: "Wikipedia (de): Flecktarn", url: "https://de.wikipedia.org/wiki/Flecktarn" },
    { label: "Wikipedia (de): Splittertarn", url: "https://de.wikipedia.org/wiki/Splittertarn" },
    wikipedia("List_of_military_clothing_camouflage_patterns"),
  ],
  related: ["strichtarn"],
} satisfies PresetStory;
