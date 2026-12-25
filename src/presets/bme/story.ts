import type { PresetStory } from "@/data/preset-stories";

export default {
  summary: {
    ja: "フランス軍が 2022 年に発表した汎用迷彩。名称は「多環境迷彩」を意味する。森林用と砂漠用に分かれていた従来の 2 種類を 1 つに置き換えるもので、部隊への支給は 2024 年 12 月開始と報じられた。",
    en: "A general-purpose camouflage unveiled by the French military in 2022. The name means “multi-environment camouflage”. It replaces separate woodland and desert patterns, with issue to units reported to begin in December 2024.",
  },
  trivia: {
    ja: "自然物のような形に混じる三角形は、「スコルピオン」迷彩から着想を得たもの。色数は 6 色とされ、雪の多い地域向けの版も予定されていると報じられた。",
    en: "The triangles among its natural shapes were inspired by the “Scorpion” camouflage. It is described as a six-color design, and a version for snowy areas was reported to be planned.",
  },
  sources: [
    {
      label: "Forces Operations Blog (2024-11-22)",
      url: "https://www.forcesoperations.com/debut-de-deploiement-imminent-pour-le-bariolage-multi-environnement/",
    },
    {
      label: "Zone Militaire (2022-05-12)",
      url: "https://www.opex360.com/2022/05/12/larmee-de-terre-adopte-un-bariolage-passif-multi-environnement-pour-les-treillis-de-ses-soldats/",
    },
    {
      label: "Terre Mag (ministère des Armées)",
      url: "https://www.terremag.defense.gouv.fr/enquetes/tim-vous-explique/le-bariolage-multi-environnement-bientot-en-dotation-dans-larmee-de",
    },
  ],
  related: ["cce"],
} satisfies PresetStory;
