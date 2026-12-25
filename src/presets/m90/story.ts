import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "スウェーデン軍が 1990 年前後に導入した迷彩。自国の森と平野に合わせた独自の柄で、直線で切った大きな多角形が特徴。",
    en: "Introduced by the Swedish military around 1990. A home-grown design for the country's forests and plains, it is known for its large, straight-edged polygons.",
  },
  trivia: {
    ja: "もとは戦闘機や車両のための迷彩で、人の体に合わせて 66 分の 1 に縮小された。スウェーデンでは「落ち葉の山」の愛称がある。",
    en: "It began as camouflage for aircraft and vehicles and was scaled down 1:66 to fit a person. Its Swedish nickname means “leaf pile”.",
  },
  sources: [wikipedia("M90_(camouflage)"), camopedia("Sweden")],
  related: ["splinter"],
} satisfies PresetStory;
