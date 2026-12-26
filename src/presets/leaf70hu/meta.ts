import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "ハンガリー リーフ II 風", en: "Hungarian Leaf II-inspired (1970s)" },
  note: {
    ja: "1970 年代〜 4 色。明るい緑と青緑が入り組む上に、赤紫の茶とカーキの塊が散る。縁はカシワの葉のように切れ込む",
    en: "1970s– 4 colors. Purple brown and khaki patches scattered over interlocking light green and blue green, with edges notched like oak leaves",
  },
  country: "hu",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1970s",
  svg: false,
  colorNames: { パープルブラウン: "Purple Brown" },
} satisfies PresetMeta;
