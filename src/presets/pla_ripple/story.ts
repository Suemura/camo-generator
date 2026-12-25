import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国海軍が 1990 年代初めに導入したとされる、青い横縞の迷彩。使われたのは数年だけだったと見られている。",
    en: "A blue, horizontally striped camouflage reportedly introduced by the Chinese navy in the early 1990s. It was probably used for only a few years.",
  },
  trivia: {
    ja: "中国海軍の青い迷彩はその後、ウッドランド系を経て、2007 年にピクセル状の 07 式へ移った。",
    en: "The Chinese navy’s blue camouflage later moved to woodland styles, and then to the pixelated Type 07 in 2007.",
  },
  sources: [camopedia("China")],
} satisfies PresetStory;
