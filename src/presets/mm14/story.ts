import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ウクライナ軍が 2014 年に導入した標準のデジタル迷彩。それまでの「ドゥボク」迷彩に代わって全軍で採用された。",
    en: "The Ukrainian military's standard digital pattern, introduced in 2014. It replaced the earlier “Dubok” camouflage across the armed forces.",
  },
  trivia: {
    ja: "通称は「ピクセル」。2025 年にマルチカム系の MM-25 も発表されたが、2026 年に調達の中止が伝えられ、MM-14 が使われ続けている。",
    en: "It is commonly called “pixel”. A MultiCam-style pattern, MM-25, was announced in 2025, but its procurement was reported halted in 2026 and MM-14 remains in use.",
  },
  sources: [camopedia("Ukraine"), wikipedia("MM-14"), wikipedia("Dubok_(camouflage)")],
} satisfies PresetStory;
