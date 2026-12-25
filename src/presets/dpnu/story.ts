import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストラリア海軍が 2008 年に採用した作業服の迷彩。陸軍の DPCU を灰色系にした配色で、北部の哨戒艇の乗員から支給が始まった。",
    en: "A working-uniform camouflage adopted by the Royal Australian Navy in 2008. It recolors the army’s DPCU in greys, and patrol boat crews in the north received it first.",
  },
  trivia: {
    ja: "上腕には反射テープが付く。海に落ちた乗員を見つけやすくするためのもの。2021 年秋からは、マルチカム系の後継迷彩 MMPU への置き換えが始まった。",
    en: "Reflective tape on the upper arms helps rescuers find a sailor who falls overboard. A MultiCam-style successor, MMPU, began replacing it in the fall of 2021.",
  },
  sources: [
    camopedia("Australia"),
    {
      label: "Australian National Maritime Museum",
      url: "https://collections.sea.museum/objects/160622/trousers-for-a-dpnu-disruptive-pattern-navy-uniform",
    },
    wikipedia("Disruptive_Pattern_Camouflage_Uniform"),
  ],
  related: ["auscam"],
} satisfies PresetStory;
