import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 年は二次資料 (Camopedia) による。基地の格納庫や滑走路を想定した柄とされるので urban
  label: { ja: "空自デジタル迷彩風 (日本)", en: "JASDF Digital-inspired (Japan)" },
  note: {
    ja: "2009 年頃〜 5 色。明るい灰の地に青灰と灰の塊が密に並び、赤茶と黒褐色が少しだけ散る",
    en: "c. 2009– 5 colors. Dense blue-grey and grey clusters on light grey, with a few red-brown and brown-black patches",
  },
  country: "jp",
  group: "digital",
  env: ["urban"],
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
