import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "西ドイツ連邦軍が 1976 年の迷彩服の比較試験（Truppenversuch 76）で試した図案の 1 つ。採用はされず、同じ試験で選ばれたフレックターン B が後に制式になった。",
    en: "One of the patterns the West German Bundeswehr tested in its 1976 camouflage trials (Truppenversuch 76). It was not adopted; Flecktarn B, chosen in the same trials, later became standard.",
  },
  trivia: {
    ja: "ドイツ語の Sägezahn は「のこぎりの歯」。ドイツ語版 Wikipedia は、第二次大戦中の椰子（Palmen）柄の要素を取り入れたとしている。",
    en: "Sägezahn is German for “saw tooth”. German Wikipedia says the design reused elements of the wartime palm (Palmen) pattern.",
  },
  sources: [
    camopedia("Germany"),
    {
      label: "Wikipedia (de): Flecktarn (Bundeswehr)",
      url: "https://de.wikipedia.org/wiki/Flecktarn_(Bundeswehr)",
    },
  ],
  related: ["flecktarn"],
} satisfies PresetStory;
