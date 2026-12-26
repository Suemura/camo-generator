import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "シリア軍の空挺・コマンド部隊が 1970 年代半ばから 1990 年代まで使った迷彩。フランスのリザード迷彩をもとに、縞を鮮やかな赤と暗い緑に変えている。",
    en: "Worn by Syrian airborne and commando units from the mid-1970s into the 1990s. It is based on French lizard camouflage, with the stripes changed to vivid red and dark green.",
  },
  trivia: {
    ja: "製造ロットによる色の差が大きく、赤は赤紫寄りから朱色寄りまである。縞が縦の布もあるが、ここでは多数派の横縞に合わせた。レバノンの部隊や PLO の一部でも使われたとされる。",
    en: "Colors vary widely between production runs, with reds from magenta to vermilion. Some cloth has vertical stripes; this preset follows the more common horizontal version. It is also said to have been worn by some Lebanese and PLO elements.",
  },
  sources: [
    camopedia("Syria"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["lizard", "m64pt"],
} satisfies PresetStory;
