import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "Nano 雪上型風 (トルコ)", en: "Nano Snow-inspired (Turkey)" },
  note: {
    ja: "2008 年の乾燥地型 (M2008) から派生した雪上版。4 色。白地に 2 段の青灰の塊。褐色は白い島の縁に沿って横へ連なり、粒に崩れる",
    en: "Snow version derived from the 2008 arid pattern. 4 colors. Two tones of blue-gray on white, with brown running along the white islands and breaking into grains",
  },
  country: "tr",
  group: "digital",
  env: ["snow"],
  // 登場時期は不明。元の M2008 の年代に合わせた仮の分類で、note の 2008 年は派生元の年 (棚で元の型の後ろに並ぶ)
  era: "2000s",
  svg: true,
} satisfies PresetMeta;
