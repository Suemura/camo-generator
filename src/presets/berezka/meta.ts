import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 色で溶け込むのではなく明色の塊で人型シルエットを破断させる設計。
  // デジタル系ではなく粗いステンシル版由来の階段なので group は other
  label: { ja: "ベリョースカ風 (KLMK)", en: "Berezka-inspired (KLMK)" },
  note: {
    ja: "1968〜 2 色。階段状の葉形シルエット",
    en: "1968– 2 colors. Stair-stepped leaf silhouettes",
  },
  country: "ru",
  group: "other",
  env: ["forest"],
  era: "1960s",
  svg: true,
} satisfies PresetMeta;
