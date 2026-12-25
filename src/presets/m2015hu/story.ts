import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "2015 年に設計され、2016 年からハンガリー国防軍に導入された 7 色迷彩。幅広い環境や季節で使えることを狙っている。",
    en: "A seven-color camouflage designed in 2015 and introduced into the Hungarian Defence Forces from 2016. It is meant to work across a wide range of terrain and seasons.",
  },
  trivia: {
    ja: "「HunCam」とも呼ばれる。開発ではマルチカムの配色が参考にされたとされるが、柄は複製ではないと評されている。",
    en: "It is also known as “HunCam”. MultiCam's colors are said to have informed its development, though a reviewer describes the pattern as influenced by MultiCam rather than a copy.",
  },
  sources: [
    wikipedia("Hungarian_camouflage_pattern_2015M"),
    {
      label: "Joint Forces News: Hungarian 2015M Camouflage Pattern",
      url: "https://www.joint-forces.com/kit-camo/68234-hungarian-2015m-camouflage-pattern",
    },
  ],
  related: ["multicam"],
} satisfies PresetStory;
