import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "フランスの特殊作戦司令部に属する山岳部隊が使う雪上迷彩。アルプスなどの雪に覆われた土地向けに、英国の Arktis 社が設計したとされる。",
    en: "A snow pattern worn by mountain units under France’s Special Operations Command. The British company Arktis is credited with designing it for the Alps and other snow-covered terrain.",
  },
  trivia: {
    ja: "白地にはオフホワイトの形も刷られているが、写真ではほとんど見分けられない。登場は 2004 年ごろとする資料があるものの、ほかの資料では確かめられていない。",
    en: "Off-white shapes are printed into the white ground, though they barely show in photographs. One source dates the pattern to around 2004, but this is not confirmed elsewhere.",
  },
  sources: [
    camopedia("France"),
    {
      label: "Megacamo: Camouflage Centre Europe (CCE)",
      url: "https://megacamo.com/camouflage-centre-europe-cce-history/",
    },
  ],
  related: ["cce"],
} satisfies PresetStory;
