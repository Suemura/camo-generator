import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "英国軍が 1966 年に導入し、2010 年代まで使い続けた標準迷彩。DPM は「輪郭を分断する柄の生地」という意味。",
    en: "The British military's standard camouflage, introduced in 1966 and used into the 2010s. DPM stands for “Disruptive Pattern Material”.",
  },
  trivia: {
    ja: "40 年以上使われた長寿の迷彩で、世界各国に模倣された。後継の MTP にも DPM の形が受け継がれている。",
    en: "In service for over 40 years, it was copied around the world. Its shapes live on in its successor, MTP.",
  },
  sources: [camopedia("United_Kingdom")],
} satisfies PresetStory;
