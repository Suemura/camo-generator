import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "米国で 1953 年に登場した両面柄の、葉を描いた緑の面。海兵隊のシェルターハーフ（携帯テントの布）に使われ、1959 年には両面のヘルメットカバーにも採用された。",
    en: "The green, leaf-printed side of a reversible American pattern introduced in 1953. It was used for the Marine Corps shelter half, a piece of tent cloth, and from 1959 for a reversible helmet cover.",
  },
  trivia: {
    ja: "裏面の茶色い雲の柄は「ミッチェル」と呼ばれる。ELMC のブログによると、この名は葉の面にも誤って使われることが多い。葉の面の通称は「ワインリーフ」や「バインリーフ」。",
    en: "The brown cloud design on the other side is known as “Mitchell”. According to the ELMC blog, that name is often applied to the leaf side by mistake. The leaf side is nicknamed “wine leaf” or “vine leaf”.",
  },
  sources: [
    camopedia("USA"),
    {
      label: "ELMC Blog: Marine Corps Camo",
      url: "https://blog.elmc.co/view-post/marine-corps-camo",
    },
    {
      label: "Vietnam Gear: Mitchell Pattern Helmet Cover",
      url: "https://www.vietnamgear.com/kit.aspx?kit=374",
    },
  ],
  related: ["mitchell53"],
} satisfies PresetStory;
