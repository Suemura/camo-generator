import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国人民解放軍の「星空」迷彩のうち、21 式と呼ばれる版。07 式の後継にあたり、Camopedia によれば 2021 年に全軍での採用が公式に発表された。ここではジャングル（叢林）向けの配色を基にしている。",
    en: "The Type 21 version of the Chinese People's Liberation Army's “Starry Sky” (Xingkong) camouflage, successor to Type 07. According to Camopedia, its adoption for the entire PLA was officially announced in 2021. This preset follows the jungle colorway.",
  },
  trivia: {
    ja: "07 式と違い、軍種ごとの配色は無い。Camopedia はジャングル・ゴビ・砂漠・市街地の 4 配色を挙げ、色は環境で決まるとする。ほかに雪用の版もある。採用の年は資料で割れ、Wikipedia は 19 式と 21 式の服をまとめて「星空」と呼び、2019 年の採用としている。",
    en: "Unlike Type 07, there are no separate colors for each service branch. Camopedia lists four colorways chosen by environment: jungle, Gobi, desert and urban. There is also a snow version. Sources differ on the date: Wikipedia treats the Type 19 and Type 21 uniforms together as Xingkong and dates its adoption to 2019.",
  },
  sources: [camopedia("China"), wikipedia("Xingkong_(camouflage)")],
  related: ["pla07"],
} satisfies PresetStory;
