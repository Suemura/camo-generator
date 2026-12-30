import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "第一次大戦の最後の 2 年に、ドイツの航空隊が機体に使った迷彩。翼や胴体に張る布へ、あらかじめ多角形を刷った。",
    en: "A camouflage used on German military aircraft in the last two years of the First World War. The polygons were printed on the fabric before it covered the wings and fuselage.",
  },
  trivia: {
    ja: "手で塗ると時間がかかり、塗料の分だけ機体も重くなるので、刷った布に置き換えられた。機体の下面には、同じ図案の淡い配色を張った。",
    en: "Painting by hand was slow and added weight, so pre-printed fabric replaced it. Lighter versions of the pattern covered the undersides.",
  },
  sources: [wikipedia("Lozenge_camouflage")],
  related: ["dazzle"],
} satisfies PresetStory;
