import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ベルギー軍が 1956 年に採用した迷彩の、最初の版。当初は主に空挺コマンド部隊が使い、のちに柄を変えながらベルギー軍全体へ広まった。",
    en: "The first version of the camouflage adopted by the Belgian military in 1956. Paracommandos were its main users at first; it later spread across the Belgian forces in several revised versions.",
  },
  trivia: {
    ja: "「ジグソー」は通称。改版を重ねて 60 年以上使われ、2022 年からマルチカムへの置き換えが始まった。",
    en: "“Jigsaw” is a nickname. Revised several times, the family stayed in use for more than 60 years before MultiCam began to replace it in 2022.",
  },
  sources: [wikipedia("Jigsaw_camouflage")],
} satisfies PresetStory;
