import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "チェコスロバキア軍が 1960 年に採用した柄。Camopedia は第 22 空挺旅団向けとし、チェコ軍の公式サイトも空挺兵の上着（1960〜1966 年）として紹介している。ほかの部隊でも使われたとする資料もある。",
    en: "A pattern adopted by the Czechoslovak army in 1960. Camopedia says it was issued to the 22nd Airborne Brigade, and the Czech army's website shows it on a paratrooper blouse dated 1960–1966. Other sources say more units wore it too.",
  },
  trivia: {
    ja: "mlok はサラマンダーのこと。鮮やかな配色から、収集家には「ピエロ柄（clown pattern）」とも呼ばれる。同じ「vz.60」の名には「針」（jehličí）と呼ばれる別の柄もあり、そちらが長く使われた。資料は 4 色とするが、布の写真では黄が 2 色に分かれるため、このプリセットは 5 色にしている。",
    en: "Mlok means salamander, and collectors also call it the “clown pattern” for its bright colors. The vz. 60 name covers another pattern too, known as jehličí (needles), which stayed in use far longer. Sources describe four colors, but photos of the fabric show two distinct yellows, so this preset uses five.",
  },
  sources: [
    camopedia("Czechoslovakia"),
    {
      label: "ČT24: Jehličí začalo maskovat armádu před 60 lety",
      url: "https://ct24.ceskatelevize.cz/clanek/domaci/jehlici-zacalo-maskovat-armadu-pred-60-lety-vydrzelo-i-po-revoluci-356663",
    },
    {
      label: "Armáda České republiky: Maskáče",
      url: "https://acr.mo.gov.cz/scripts/detail.php?id=44804&tmplid=512",
    },
    {
      label: "UniformEnjoyer: Czechoslovakian Vz 60 mlok",
      url: "https://www.deviantart.com/uniformenjoyer/art/Czechoslovakian-Vz-60-mlok-1077572924",
    },
  ],
} satisfies PresetStory;
