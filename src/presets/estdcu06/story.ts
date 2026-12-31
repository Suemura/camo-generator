import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "エストニア軍が 2006 年に採用したデジタル迷彩。名前は Estonian Digital Combat Uniform の略で、旧ソ連系の迷彩を置き換えた。",
    en: "The digital pattern Estonia introduced in 2006. The name is short for Estonian Digital Combat Uniform, and it replaced a Soviet-derived pattern.",
  },
  trivia: {
    ja: "デザインしたのはアンドレス・リュル。予備役の部隊では、しばらく古い迷彩服の在庫が使われた。",
    en: "It was designed by Andres Lüll. Reserve units kept wearing old stock for some time.",
  },
  sources: [camopedia("Estonia")],
  related: ["ttsko84"],
} satisfies PresetStory;
