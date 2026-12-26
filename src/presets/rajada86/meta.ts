import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "ラジャーダ風 (ブラジル陸軍)", en: "Rajada-inspired (Brazilian Army)" },
  note: {
    ja: "1980 年代〜 3 色と、その重なり。淡い灰緑の地に、端が尖った毛に割れる赤茶と緑の筆跡が斜めに重なる",
    en: "1980s– 3 colors plus their overlap. Slanting maroon and green brushstrokes with split, pointed ends overlap on pale grey-green",
  },
  country: "br",
  group: "stroke",
  env: ["jungle", "forest"],
  era: "1980s",
  svg: false,
  colorNames: { マルーン: "Maroon" },
} satisfies PresetMeta;
