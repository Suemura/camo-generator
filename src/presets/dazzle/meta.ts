import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "ダズル迷彩風 (第一次大戦の船)", en: "Dazzle-inspired (WWI ships)" },
  note: {
    ja: "1917〜 5 色。面ごとに縞の向きが変わり、船の向きと速さを読み違えさせる",
    en: "1917– 5 colors. Stripes change direction from panel to panel to disguise heading and speed",
  },
  country: "uk",
  group: "geometric",
  env: ["marine"],
  era: "1910s",
  svg: false,
  colorNames: { シーグリーン: "Sea Green" },
} satisfies PresetMeta;
