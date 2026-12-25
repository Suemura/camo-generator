import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "インドネシア海軍が 2011 年半ばに艦艇の乗員用として採用した迷彩。名称は「航海迷彩」を意味する。",
    en: "A camouflage adopted by the Indonesian Navy for ship crews in mid-2011. The name means “sailing camouflage”.",
  },
  trivia: {
    ja: "実物の柄には軍艦のシルエットが隠れている。このアプリでは再現せず、不揃いな横長の帯に置き換えた。",
    en: "The real pattern hides the silhouette of a warship. This app does not reproduce it and uses irregular bands instead.",
  },
  sources: [camopedia("Indonesia")],
} satisfies PresetStory;
