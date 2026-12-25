import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スイス軍が 1993 年から支給した戦闘服の迷彩。赤の目立つ TAZ 83 に代わる標準の柄になった。",
    en: "Issued to the Swiss Armed Forces from 1993. It became the standard pattern in place of the strikingly red TAZ 83.",
  },
  trivia: {
    ja: "先代の柄をもとに、赤と白い斑点をなくして作られた。開発にはチューリッヒ工科大学も関わったとされる。",
    en: "It is based on its predecessor, minus the red and the white spots. ETH Zurich is said to have had a part in its creation.",
  },
  sources: [
    wikipedia("TAZ_90"),
    {
      label: "Team-PAK: Tarnmuster CH-Armee",
      url: "https://www.team-pak.ch/tarnmuster-ch-armee.html",
    },
  ],
  related: ["taz83"],
} satisfies PresetStory;
