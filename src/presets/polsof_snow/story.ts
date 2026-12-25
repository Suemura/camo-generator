import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ポーランドの特殊部隊が、冬の雪上での任務のために 2016〜17 年頃に導入した迷彩。白地に、砂色の粒の混じる灰褐色の塊を置き、褐色で縁取っている。",
    en: "Introduced around 2016–17 for Polish Special Operations Forces on winter missions in snow. Greyish brown shapes with sand-colored pixels and a brown outline are set on white.",
  },
  trivia: {
    ja: "服は完全なリバーシブルで、表が迷彩、裏が白の無地になっている。ポーランド軍の雪用の服は、以前は白の無地だけで、山岳部隊などが 1990 年代まで使っていた。",
    en: "The uniform is fully reversible, with the pattern on one side and plain white on the other. Earlier Polish snow clothing was simply plain white, worn by mountain units and others well into the 1990s.",
  },
  sources: [camopedia("Poland")],
  related: ["wz93", "schneetarn_bw"],
} satisfies PresetStory;
