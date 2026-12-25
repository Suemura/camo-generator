import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツ国防軍が 1943 年から支給した迷彩。1931 年制定のスプリンター迷彩を元に、図形の縁へ網点を足してぼかし、色の比を緑が多くなるように逆転させた。",
    en: "Issued by the German Wehrmacht from 1943. It reworked the 1931 splinter pattern by adding a dithered border around the shapes and reversing the color ratio so that green dominates.",
  },
  trivia: {
    ja: "名前は「湿地の柄」の意味。緑が強いものや黄褐色が強いものがあるが、意図した変更ではなく、工場ごとの製造条件の違いとみられている。",
    en: "The name means “marsh pattern”. Some prints look greener and others more tan, which appears to reflect manufacturing conditions at individual factories rather than deliberate design.",
  },
  sources: [camopedia("Germany_(Third_Reich)"), wikipedia("Sumpftarnmuster")],
  related: ["splinter"],
} satisfies PresetStory;
