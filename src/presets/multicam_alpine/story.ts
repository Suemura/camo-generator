import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国の Crye Precision 社が 2013 年 11 月に発表した、マルチカムの環境別シリーズの 1 つ。雪に覆われた土地向け。軍の制式迷彩ではなく、企業の商用図案。",
    en: "One of a family of environment-specific MultiCam variants that the US company Crye Precision unveiled in November 2013, this one for snow-covered terrain. It is a commercial design, not a military standard pattern.",
  },
  trivia: {
    ja: "色だけを替えた柄ではない。元のマルチカムの布と重ねると、暗い筆致には同じ形のものがあるが、その下の地は別の形に描き直されている。",
    en: "It is more than a recolor. Lay it over original MultiCam cloth and some of the dark strokes match, but the ground beneath them has been redrawn.",
  },
  sources: [
    wikipedia("MultiCam"),
    {
      label: "Soldier Systems Daily: Crye Precision Releases New MultiCam Patterns",
      url: "https://soldiersystems.net/2013/11/26/crye-precision-releases-new-multicam-patterns-and-reinvents-website/",
    },
  ],
  related: ["multicam"],
} satisfies PresetStory;
