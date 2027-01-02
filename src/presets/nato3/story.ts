import type { PresetStory } from "@/data/preset-stories";

export default {
  summary: {
    ja: "1984 年に NATO 諸国向けの共通塗装として定められ、米国・ドイツ・フランスの戦車や車両が採用した 3 色迷彩。米陸軍では MERDC と呼ばれる 4 色塗装を置き換えた。",
    en: "A shared three-color vehicle scheme standardized for NATO countries in 1984 and adopted by the US, Germany and France. In the US Army it replaced the four-color MERDC patterns.",
  },
  trivia: {
    ja: "採用は任意で、英国とイタリアは加わらなかった。フランスの車両は緑が明るく、茶も淡い。",
    en: "Adoption was voluntary, and Britain and Italy opted out. French vehicles use a brighter green and a lighter brown.",
  },
  sources: [
    {
      label: "The World Wars: AFV Colors and Camouflage, US Army & USMC",
      url: "https://www.theworldwars.net/resources/file.php?r=camo_usar",
    },
    {
      label: "Armored Warfare: Historical Camouflages - USA and France",
      url: "https://armoredwarfare.com/en/news/general/historical-camouflages-usa-and-france",
    },
  ],
  related: ["woodland"],
} satisfies PresetStory;
