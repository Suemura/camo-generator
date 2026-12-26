import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スロバキア軍が 2007 年に採用したデジタル迷彩の森林型（Les）。通称の Kocky は「立方体」を意味する。",
    en: "The forest version (Les) of the digital camouflage adopted by the Slovak armed forces in 2007. Its nickname, Kocky, means cubes.",
  },
  trivia: {
    ja: "2025 年 12 月に、曲線的な形を使う後継の vz. 2025 への更新が発表された。",
    en: "In December 2025 a successor with organic shapes, vz. 2025, was announced.",
  },
  sources: [
    camopedia("Slovakia"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["cadpat", "marpat"],
} satisfies PresetStory;
