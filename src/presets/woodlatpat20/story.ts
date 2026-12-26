import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ラトビア軍が 2020 年 4 月に公開した迷彩で、M20 とも呼ばれる。四角い画素を使うそれまでの LATPAT とは別の、破片を敷き詰めた図案になった。",
    en: "A camouflage unveiled by the Latvian armed forces in April 2020, also called M20. It moved from the square pixels of the earlier LATPAT to a design of packed shards.",
  },
  trivia: {
    ja: "国家警備隊の研究部門の 5 人が、ラトビアの森林に合わせて開発したとされる。実物の布には、軍の略称 NBS の文字が入る。",
    en: "It is said to have been developed for Latvian terrain by five members of a National Guard research centre. The real cloth carries the initials NBS, for the armed forces.",
  },
  sources: [
    camopedia("Latvia"),
    {
      label: "Joint Forces News: Latvia Issues WoodLatPat Camo",
      url: "https://www.joint-forces.com/world-news/31596-stop-press-latvia-issues-woodlatpat-camo",
    },
    {
      label: "Joint Forces News: Latvian M20 WoodLatPat Camouflage Update",
      url: "https://www.joint-forces.com/kit-camo/61619-latvian-m20-woodlatpat-camouflage-update",
    },
  ],
  related: ["m90", "splinter"],
} satisfies PresetStory;
