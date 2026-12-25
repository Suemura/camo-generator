import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "太平洋戦線のジャングル戦のため、米軍が 1942 年に急いで導入した迷彩。両面仕様の表側で、主に海兵隊が使った。",
    en: "Rushed into US service in 1942 for jungle fighting in the Pacific. This is the front of a reversible fabric used mostly by the Marine Corps.",
  },
  trivia: {
    ja: "デザインしたのは軍人ではなく、園芸家で雑誌の庭園担当編集者だったノーベル・ギレスピー。",
    en: "It was designed not by a soldier but by Norvell Gillespie, a horticulturist and magazine garden editor.",
  },
  sources: [camopedia("USA")],
} satisfies PresetStory;
