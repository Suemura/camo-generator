import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "英国軍が 2010 年から使う現行の標準迷彩。砂漠・緑地・山・市街地が入り混じるアフガニスタンで、1 着で通用することを目指した。",
    en: "The British military's current standard, in use since 2010. It was made to work as one uniform across Afghanistan's mix of desert, greenery, mountains and towns.",
  },
  trivia: {
    ja: "試験で最も優れていたマルチカムの配色を使い、形は英国伝統の DPM に近づけてある。森林用と砂漠用の DPM は、2013 年までに置き換えられた。",
    en: "It takes its colors from MultiCam, the best performer in trials, and its shapes from Britain's traditional DPM. By 2013 it had replaced both woodland and desert DPM.",
  },
  sources: [wikipedia("Multi-Terrain_Pattern"), camopedia("United_Kingdom")],
  related: ["multicam", "dpm", "ddpm"],
} satisfies PresetStory;
