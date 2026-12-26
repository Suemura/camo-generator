import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "南アフリカ警察 (SAP) が 1973 年から使った迷彩。1969 年に採用した 1st パターンから「汚れ」と「風車」の形を除き、葉の形を残した改訂版。",
    en: "Used by the South African Police (SAP) from 1973. It revises the 1st pattern of 1969, dropping its “smudge” and “pinwheel” shapes and keeping the foliage.",
  },
  trivia: {
    ja: "元は 1960 年代にスポーツ用品店で売られていた民生品の図案。複数の会社が刷ったため、布ごとの色の差が大きい。年代は Camopedia と ICUS の南アフリカの項が 1973 年で一致するが、ICUS のローデシアの項は、同じ図案を 1967 年頃からとしている。",
    en: "It began as a civilian design sold in sporting outlets in the 1960s, and its colors vary widely because several firms printed it. Camopedia and the ICUS entry for South Africa both give 1973, but the ICUS entry for Rhodesia dates the same pattern from about 1967.",
  },
  sources: [
    camopedia("South_Africa"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
  related: ["soldier2000", "brushstroke"],
} satisfies PresetStory;
