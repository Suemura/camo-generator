import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "セルビア軍が 2010 年秋から使うデジタル迷彩。軍事技術研究所 (VTI) が、先代の M-MDU-02 の柄を縮小して細かく崩し、ピクセル化した。",
    en: "A digital pattern used by the Serbian Army since fall 2010. The Military Technical Institute (VTI) scaled down, fragmented and pixelated the earlier M-MDU-02.",
  },
  trivia: {
    ja: "もとになった M-MDU-02 はユーゴスラビア時代の M89「オークリーフ」の形を受け継いでいるため、ピクセル化した今の柄にも 1989 年の図案の名残がある。",
    en: "M-MDU-02 itself kept the shapes of the Yugoslav-era M89 “oak leaf” design, so the pixelated pattern still carries traces of a 1989 print.",
  },
  sources: [
    camopedia("Serbia"),
    {
      label: "Joint Forces News: Serbian M-MDU-10 Camo",
      url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
    },
  ],
} satisfies PresetStory;
