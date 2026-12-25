import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストラリアが自国の地形に合わせて開発し、1980 年代半ばに採用した迷彩。乾いた大地と低木に合う、明るい黄土色が基調。",
    en: "Developed by Australia to suit its own landscape and adopted in the mid-1980s. Its light khaki base matches dry ground and scrub.",
  },
  trivia: {
    ja: "柄の一部がウサギの絵に見えることから「バニーカム」とも呼ばれる。",
    en: "It is also called “bunny cam”, because some of the shapes look like cartoon rabbits.",
  },
  sources: [camopedia("Australia")],
} satisfies PresetStory;
