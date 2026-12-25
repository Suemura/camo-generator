import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ナチス・ドイツの武装親衛隊が 1937 年頃から使った、両面プリントの被服の柄。表裏で春夏と秋冬の配色に分かれ、これは緑の入る夏側にあたる。",
    en: "A pattern printed on reversible garments used by Nazi Germany's Waffen-SS from about 1937. One side carried spring/summer colors and the other autumn/winter; this is the greener summer side.",
  },
  trivia: {
    ja: "「プラタナス」の名は当時の呼び名ではなく、戦後の収集家が付けたもの。使用の終わりは資料によって 1942 年とも 1944 年ともされる。",
    en: "“Plane tree” is not the period name; postwar collectors coined it. Sources give the end of its use as either 1942 or 1944.",
  },
  sources: [
    wikipedia("German_World_War_II_camouflage_patterns"),
    {
      label: "Wikipedia (de): Flecktarn",
      url: "https://de.wikipedia.org/wiki/Flecktarn",
    },
  ],
  related: ["flecktarn"],
} satisfies PresetStory;
