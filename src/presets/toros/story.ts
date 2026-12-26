import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシアの民間企業 Tactic-9 が、ソ連以来の迷彩ベリョースカを雪原向けに作り替えた商用図案。軍の制式迷彩ではない。発売年は確認できておらず、2010 年代という分類は推定。",
    en: "A commercial pattern by the private Russian company Tactic-9, reworking the Soviet-era Berezka for snow. It is not an official military issue. Its release year is unconfirmed, so placing it in the 2010s is an estimate.",
  },
  trivia: {
    ja: "「トーロス」は、海氷がぶつかって盛り上がった氷の丘を指す言葉。布の写真を比べると、葉の形も並びもベリョースカと重なる。",
    en: "“Toros” is a word for a ridge of piled-up sea ice. Comparing photos of the cloth, the leaf shapes and their layout line up with Berezka.",
  },
  sources: [
    camopedia("Russia"),
    {
      label: "Internet Archive: Tactic-9 (Маскирующие рисунки)",
      url: "https://web.archive.org/web/20170120040840/http://tactic-9.ru/index.php?module=page&slice=maskirujushie-risunki",
    },
  ],
  related: ["berezka"],
} satisfies PresetStory;
