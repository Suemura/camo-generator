import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランス軍の砂漠迷彩。1989 年に採用されたとされる (1988 年や 1990 年頃とする資料もある)。通称は、湾岸戦争でのフランス軍の作戦名「ダゲ」から。",
    en: "France's desert camouflage, said to have been adopted in 1989 (other accounts give 1988 or about 1990). Its nickname comes from Operation Daguet, the French part of the Gulf War.",
  },
  trivia: {
    ja: "ヨーロッパの森林向けの CCE の砂漠版とされるが、色は 4 色から 3 色に減り、形は CCE より大きい。2024 年から新しい迷彩への置き換えが予定されていた。",
    en: "It is described as the desert variant of the woodland CCE, but with three colors instead of four and larger shapes. It was due to be replaced by a new pattern from 2024.",
  },
  sources: [
    wikipedia("Camouflage_Daguet"),
    {
      label: "Wikipédia: Bariolage zone désertique",
      url: "https://fr.wikipedia.org/wiki/Bariolage_zone_d%C3%A9sertique",
    },
    camopedia("France"),
  ],
  related: ["cce"],
} satisfies PresetStory;
