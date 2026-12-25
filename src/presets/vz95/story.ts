import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "チェコ軍が 1995 年から導入した野戦・勤務服「vz.95」の森林用の柄。Camopedia は、チェコスロバキア時代の 1985 年に設計された「リーフ」柄の配色違いとし、元の柄は米国の ERDL の影響を受けたとみている。チェコの軍事サイト Armádní noviny は、色だけでなく斑の形にも手が入ったとしている。",
    en: "The woodland pattern of the vz. 95 field and service uniform, which the Czech army began introducing in 1995. Camopedia describes it as a color variant of the “leaf” pattern designed in Czechoslovakia in 1985, itself influenced by the US ERDL. The Czech military site Armádní noviny says the shapes were revised as well as the colors.",
  },
  trivia: {
    ja: "茶とベージュの 2 色の砂漠版もある。Camopedia は茶の部分が元のリーフ柄の茶の形と一致するとし、Armádní noviny は英軍の砂漠迷彩を基にしたとしていて、由来は資料で割れる。森林版の色は 2007 年と 2013 年の規格で変わり、2013 年には濃緑が茶色寄りになった。このプリセットは初期（1995〜2007 年）の配色に合わせている。",
    en: "There is also a two-color desert version, and sources differ on its origin: Camopedia says its brown areas match those of the earlier leaf pattern, while Armádní noviny says it was based on the British desert camouflage. Standards issued in 2007 and 2013 changed the woodland colors, and the 2013 one shifted the dark green toward brown. This preset follows the early colors, used from 1995 to 2007.",
  },
  sources: [
    camopedia("Czech_Republic"),
    {
      label: "Armádní noviny: Maskovací vzor 95",
      url: "https://www.armadninoviny.cz/maskovaci-vzor-95.html",
    },
    {
      label: "Armádní noviny: Maskovací vzor 95 – vlastnosti",
      url: "https://www.armadninoviny.cz/maskovaci-vzor-95-vlastnosti-cast-2-.html",
    },
    {
      label: "Wikipedia (cs): Stejnokroj vzor 95",
      url: "https://cs.wikipedia.org/wiki/Stejnokroj_vzor_95",
    },
  ],
  related: ["erdl"],
} satisfies PresetStory;
