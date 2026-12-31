import type { PresetStory } from "@/data/preset-stories";

export default {
  summary: {
    ja: "第一次大戦の末期、フランスがスパッド XIII などの上面に採用した 5 色の塗装。それまでの淡い黄色一色を置き換えた。",
    en: "A five-color upper-surface scheme France adopted for aircraft such as the SPAD XIII late in WWI, replacing an overall pale yellow finish.",
  },
  trivia: {
    ja: "布張りの面の塗料には金属の粉が混ぜられていた。日光で色があせるのを防ぐためとされ、卵の殻のような鈍いつやが出た。",
    en: "Metal powder was mixed into the paint for fabric surfaces, reportedly to protect it from fading in the sun, which gave it an eggshell sheen.",
  },
  sources: [
    {
      label: "Le Tletlet Warplanes: S.P.A.D. XIII camouflage",
      url: "https://www.letletlet-warplanes.com/2014/12/10/s-p-a-d-xiii-camouflage/",
    },
    {
      label: "Wings of War: French Five-Color Camouflage",
      url: "https://wingsofwar.org/topic/24927-color-french-five-color-camouflage/",
    },
  ],
  related: ["lozenge5"],
} satisfies PresetStory;
