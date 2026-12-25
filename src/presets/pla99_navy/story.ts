import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国海軍が 1999 年頃に導入した青い迷彩。米軍の M81 ウッドランドの図案を基に、淡いラベンダーの地へ黒・濃い青・青灰を重ねる。",
    en: "A blue camouflage introduced by the Chinese navy around 1999. Based on the US M81 Woodland design, it puts black, dark blue and blue-grey on pale lavender.",
  },
  trivia: {
    ja: "2007 年に、ピクセル状の 07 式 海洋迷彩へ切り替わった。",
    en: "In 2007 it gave way to the pixelated Type 07 Ocean pattern.",
  },
  sources: [camopedia("China")],
  related: ["woodland", "pla07_ocean"],
} satisfies PresetStory;
