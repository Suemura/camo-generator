import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米空軍が 2007 年に支給を始めた戦闘服 ABU の柄。2011 年までにウッドランドと 3 カラーデザートの戦闘服を置き換え、2021 年に OCP へ交代した。",
    en: "The pattern of the US Air Force's ABU uniform, issued from 2007. By 2011 it had replaced the woodland and desert uniforms, and it gave way to OCP in 2021.",
  },
  trivia: {
    ja: "2003 年の試作は、ベトナム戦争期のタイガーストライプにならった青と灰色の縞だった。試着した隊員の意見を受けて、縁をピクセル状に変え、UCP に近い落ち着いた色に改めた。",
    en: "The 2003 prototype had blue and gray stripes modeled on Vietnam-era tigerstripe. After wear tests, it was given pixel-like edges and muted colors close to UCP.",
  },
  sources: [wikipedia("Airman_Battle_Uniform"), camopedia("USA")],
  related: ["tigerstripe", "ucp", "ocp"],
} satisfies PresetStory;
