import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国で 1953 年に登場した両面柄の片面。海兵隊のシェルターハーフ（携帯テントの布）に使われ、1959 年には両面のヘルメットカバーにも採用された。",
    en: "One side of a reversible American pattern introduced in 1953. It was used for the Marine Corps shelter half, a piece of tent cloth, and from 1959 for a reversible helmet cover.",
  },
  trivia: {
    ja: "裏面は葉の形を描いた緑の柄で、「ワインリーフ」などと呼ばれる。Vietnam Gear は、葉の面を夏用、この茶色の雲の面を冬用と説明している。",
    en: "The other side carries a green leaf design known as “wine leaf”, among other names. Vietnam Gear describes the leaf side as the summer design and this brown cloud side as the winter one.",
  },
  sources: [
    camopedia("USA"),
    {
      label: "Vietnam Gear: Mitchell Pattern Helmet Cover",
      url: "https://www.vietnamgear.com/kit.aspx?kit=374",
    },
  ],
} satisfies PresetStory;
