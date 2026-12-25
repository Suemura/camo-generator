import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツ軍が 1931 年から生産した、量産型の軍用迷彩としては最初期のもの。はじめは服ではなく、携帯テントを兼ねる三角形の布に使われた。",
    en: "One of the earliest mass-produced military camouflages, made in Germany from 1931. It was first printed not on clothing but on a triangular cloth that doubled as a tent section.",
  },
  trivia: {
    ja: "三角の布は 4 枚をボタンでつなぐと 4 人用テントになった。戦後の西ドイツ軍も、1950 年代に似た柄を短期間使っている。",
    en: "Four of the triangles buttoned together made a four-man tent. Postwar West Germany briefly used a similar pattern in the 1950s.",
  },
  sources: [camopedia("Germany_(Third_Reich)"), camopedia("Germany")],
} satisfies PresetStory;
