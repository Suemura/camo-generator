import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "07 式 寒区雪地風 (中国)", en: "Type 07 Snow-inspired (PLA)" },
  note: {
    ja: "2 色。白地に、大きさのそろった四角い点が集まって雲のような斑を作り、外ほどまばらになる",
    en: "2 colors. Equal square dots gather into cloud-like patches on white, thinning toward the edges",
  },
  country: "cn",
  group: "digital",
  env: ["snow"],
  era: "2000s",
  svg: true,
  colorNames: { オリーブブラウン: "Olive Brown" },
} satisfies PresetMeta;
