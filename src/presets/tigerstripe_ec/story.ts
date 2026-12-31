import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "エクアドルで 1970 年代から 1990 年代の初めまで使われたタイガーストライプ。鮮やかな赤やオレンジが入る。",
    en: "A tiger stripe used in Ecuador from the 1970s until the very early 1990s, with bright red or orange worked into it.",
  },
  trivia: {
    ja: "入っている色から「レッドタイガー」「オレンジタイガー」と呼ばれる。南ベトナムの柄に近い細かいものと、にじんでぼやけたものがある。後にウッドランドの写しに置き換わった。",
    en: "It is called “red tiger” or “orange tiger” after its bright color. Some prints are finely detailed like South Vietnamese ones, others look blurred. A copy of US woodland later replaced it.",
  },
  sources: [camopedia("Ecuador")],
  related: ["tigerstripe"],
} satisfies PresetStory;
