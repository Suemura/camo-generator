import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "1942 年に米軍が導入した両面迷彩の裏側。ジャングルに入る前の砂浜などで使えるよう、茶色を基調にしている。",
    en: "The reverse side of the reversible camouflage the US introduced in 1942. Its brown tones were meant for beaches rather than jungle.",
  },
  trivia: {
    ja: "服を裏返すだけで緑のジャングル面と切り替えられた。同じ柄は、両面仕様のポンチョ兼簡易テントにも使われた。",
    en: "Turning the garment inside out switched it to the green jungle side. The same print was used on a reversible poncho that doubled as a shelter.",
  },
  sources: [camopedia("USA")],
  related: ["frogskin"],
} satisfies PresetStory;
