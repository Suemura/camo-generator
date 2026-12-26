import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米海兵隊が防寒着の上に重ねる、薄い雪上用外衣の迷彩。開発者は「Disruptive Overwhite」と呼ぶ。2007 年 1 月に、カリフォルニア州の山岳戦訓練センターとアラスカ州で試験された。",
    en: "The camouflage on the thin snow overgarments US Marines wear over cold-weather clothing, which its designers call the Disruptive Overwhite. It was trialled in January 2007 at the Mountain Warfare Training Center in California and in Alaska.",
  },
  trivia: {
    ja: "「スノー MARPAT」とも呼ばれるが、MARPAT の色違いではない。手がけたのは、HyperStealth のガイ・クレイマーと、MARPAT の特許権者の 1 人でもあるティモシー・オニール。",
    en: "It is often called “Snow MARPAT”, but it is not a recolor of MARPAT. It was designed by Guy Cramer of HyperStealth and Timothy O’Neill, who is also one of the MARPAT patent holders.",
  },
  sources: [
    {
      label: "HyperStealth: USMC Snow Camouflage",
      url: "https://www.hyperstealth.com/USMC-Snow-Camouflage/",
    },
    {
      label: "KommandoPost: US Marines Snow MARPAT Overwhites",
      url: "https://kommandopost.com/2022/09/29/us-marines-snow-marpat-overwhites-2007-present/",
    },
    wikipedia("MARPAT"),
  ],
  related: ["marpat"],
} satisfies PresetStory;
