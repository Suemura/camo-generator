import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米軍が 1981 年から量産した、温帯の森林向けの標準迷彩。ベトナム戦争期の ERDL 迷彩の柄を約 60% 拡大して作られた。",
    en: "The US military's standard camouflage for temperate woodland, mass-produced from 1981. It enlarges the Vietnam-era ERDL pattern by about 60%.",
  },
  trivia: {
    ja: "世界で最も多く模倣・改変された迷彩の一つで、「迷彩柄」と聞いて多くの人が思い浮かべる姿の原型。",
    en: "It is one of the most copied and modified camouflage patterns ever made, and what many people picture when they hear the word “camo”.",
  },
  sources: [camopedia("USA")],
} satisfies PresetStory;
