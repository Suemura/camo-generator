import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "セルビアで 2001 年ごろに登場した、M89「オークリーフ」の配色替え。緑の 1 つが明るいタンに置き換わった。第 63 空挺旅団などが最初に使ったが、Camopedia は、最初の配色は製造費が高く、正式には採用されなかったとしている。",
    en: "A recoloring of the M89 “oak leaf” that appeared in Serbia around 2001, with one of the greens replaced by light tan. The 63rd Parachute Brigade was among its first users, but according to Camopedia the first color version was never officially adopted because it was expensive to produce.",
  },
  trivia: {
    ja: "名前は「2002 年型 迷彩柄 制服」にあたるセルビア語の略。後に配色を変えたものも作られ、2010 年にはこの柄を縮めてピクセル化した M-MDU-10 が登場した。",
    en: "The name abbreviates the Serbian for “Model 2002 camouflage design uniform”. A second color variation followed, and in 2010 the pattern was scaled down and pixelated to make M-MDU-10.",
  },
  sources: [
    camopedia("Serbia"),
    {
      label: "Joint Forces News: Serbian M-MDU-10 Camo",
      url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
    },
  ],
  related: ["m89yu", "m10rs"],
} satisfies PresetStory;
