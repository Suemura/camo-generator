import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "カナダ軍のデジタル迷彩 CADPAT の、砂漠やサバンナに向けた版。アフガニスタン派遣で支給が前倒しされ、2002 年に導入された。",
    en: "The version of Canada's CADPAT digital camouflage for desert and savannah. The deployment to Afghanistan sped up its issue, and it was introduced in 2002.",
  },
  trivia: {
    ja: "温帯林型の色違いに見えるが、布の写真を比べると模様の形も違う（このアプリの制作時の照合による）。2020 年代半ばから、温帯林型とともに多地形型 (MT) へ置き換えられている。",
    en: "It looks like a recolor of the temperate woodland version, but photos of the fabric show different shapes too (according to a comparison made for this app). Since the mid-2020s both have been giving way to the multi-terrain (MT) version.",
  },
  sources: [wikipedia("CADPAT"), camopedia("Canada")],
  related: ["cadpat"],
} satisfies PresetStory;
