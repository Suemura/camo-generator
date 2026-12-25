import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 導入年は二次資料で 2010〜2013 年に割れるため、年代だけを書く
  label: { ja: "海自デジタル迷彩風 (日本)", en: "JMSDF Digital-inspired (Japan)" },
  note: {
    ja: "2010 年代〜 4 色。暗い青紫の地に、横長の青灰と淡い青の細かいピクセル",
    en: "2010s– 4 colors. Fine sideways blue-grey and pale blue pixels on dark violet-blue",
  },
  country: "jp",
  group: "digital",
  env: ["marine"],
  era: "2010s",
  svg: true,
} satisfies PresetMeta;
