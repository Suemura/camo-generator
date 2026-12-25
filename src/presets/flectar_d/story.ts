import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシアの民間企業が 2006 年に出した迷彩。デンマークの M/84 によく似た柄で、空挺部隊や一部の特殊部隊が使った。",
    en: "Released in 2006 by a private Russian company. Very similar to the Danish M/84, it has been used by airborne troops and some special operations units.",
  },
  trivia: {
    ja: "末尾の D はデンマークの頭文字。ロシアでは「北」や「ウキクサ」を意味する名前でも呼ばれる。",
    en: "The D stands for Denmark. In Russia it also goes by names meaning “north” and “duckweed”.",
  },
  sources: [camopedia("Russia"), wikipedia("Flecktarn")],
  related: ["m84"],
} satisfies PresetStory;
