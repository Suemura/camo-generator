import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "アイヒェンラウプムスター風 (ドイツ)", en: "Eichenlaubmuster-inspired (Germany)" },
  note: {
    ja: "1940 年代 5 色。樫の葉のような緑の塊を茶の帯と細い暗線が二重に囲み、暗緑の斑と輪が載る",
    en: "1940s 5 colors. Oak-leaf-like green patches ringed by a brown band and a thin dark line, with dark green spots and rings",
  },
  country: "de",
  group: "woodland",
  env: ["forest"],
  era: "1940s",
  svg: false,
  colorNames: { モーヴブラウン: "Mauve Brown", ブラックグリーン: "Black Green" },
} satisfies PresetMeta;
