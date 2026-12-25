import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "デンマーク軍が 2001 年に、アフガニスタン派遣に向けて T/99 を改良した砂漠迷彩。柄は森林用の M/84 と同じで、色だけが違う。",
    en: "A desert pattern refined from the T/99 in 2001 for Danish troops in Afghanistan. The shapes match the woodland M/84; only the colors differ.",
  },
  trivia: {
    ja: "イラクでも使われたが、2010 年代に乾燥地と緑地を兼ねるマルチカム系の M/11 に置き換えられた。",
    en: "It also served in Iraq before M/11, a MultiCam pattern covering both dry and green terrain, replaced it in the 2010s.",
  },
  sources: [wikipedia("M84_camouflage_pattern"), camopedia("Denmark")],
  related: ["m84"],
} satisfies PresetStory;
