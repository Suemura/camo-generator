import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ベトナム人民軍が 2017 年に導入した K17 迷彩の沿岸警備隊型。淡い水色・黒・青・灰の 4 色で、海軍型と同じ原図を使う。",
    en: "The Coast Guard version of K17, introduced by the Vietnam People’s Army in 2017. It combines pale blue, black, blue and grey, using the same design as the Navy version.",
  },
  trivia: {
    ja: "K17 には、国連平和維持活動の要員に支給された乾燥地向けの配色もある。",
    en: "K17 also has an arid color version, issued to personnel on United Nations peacekeeping missions.",
  },
  sources: [camopedia("Vietnam")],
  related: ["k17_navy"],
} satisfies PresetStory;
