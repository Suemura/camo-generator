import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツの TacGear 社が販売する、雪原向けの商用迷彩。デンマークの M/84 の柄を基に、白地へ黒とオリーブの斑を置いた。",
    en: "A commercial snow pattern sold by the German company TacGear. Based on the Danish M/84, it sets black and olive spots on white.",
  },
  trivia: {
    ja: "民生品だが、フランス陸軍の第 13 竜騎兵落下傘連隊が雪中で使うとされる。登場時期は確認できておらず、年代は仮の分類。",
    en: "Though a commercial product, it is reportedly used in snow by France's 13th Parachute Dragoon Regiment. Its release date is unconfirmed, so the era shown here is provisional.",
  },
  sources: [wikipedia("Flecktarn"), wikipedia("M84_camouflage_pattern")],
  related: ["m84"],
} satisfies PresetStory;
