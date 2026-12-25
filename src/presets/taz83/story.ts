import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スイス軍が 1983 年に導入した戦闘服の迷彩。1957 年から使っていた赤の目立つ柄を引き継ぎ、1990 年代初めに TAZ 90 へ置き換えられた。",
    en: "Used on a Swiss combat uniform introduced in 1983. It carried on a strikingly red design in use since 1957 and gave way to the TAZ 90 in the early 1990s.",
  },
  trivia: {
    ja: "原型は、第二次大戦末期のドイツの迷彩「ライバームスター」。スイス兵には「4 種の果物のパジャマ」と呼ばれた。",
    en: "It descends from Leibermuster, a German pattern from the end of WWII. Swiss soldiers called it “four-fruit pajamas”.",
  },
  sources: [wikipedia("Alpenflage"), camopedia("Switzerland")],
} satisfies PresetStory;
