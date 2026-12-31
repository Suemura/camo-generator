import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "2000 年代の初めから使われている、ケニア空軍の迷彩。英軍の DPM の形を、青紫の地に緑と朱と黒で染めている。",
    en: "Worn by the Kenya Air Force since the early 2000s. It prints the shapes of British DPM in green, orange-red and black over violet-blue.",
  },
  trivia: {
    ja: "ケニア軍は 1980 年代から英軍 DPM の派生柄を着ていて、年代によって色も布地も大きく違う。",
    en: "Kenyan forces have worn variations of British DPM since the 1980s, with colors and fabrics varying widely over the years.",
  },
  sources: [camopedia("Kenya")],
  related: ["dpm"],
} satisfies PresetStory;
