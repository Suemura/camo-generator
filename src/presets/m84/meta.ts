import type { PresetMeta } from "@/data/presets-meta";

// ---- M/84 系 (独 5 版を 3 群に統合した配色替え) ----
export default {
  label: { ja: "M/84 風 (デンマーク)", en: "M/84-inspired (Denmark)" },
  note: {
    ja: "1984〜2018 3 色。独図案を 3 色に統合",
    en: "1984–2018 3 colors. German pattern merged into 3 colors",
  },
  country: "dk",
  group: "woodland",
  env: ["forest"],
  era: "1980s",
  svg: false,
} satisfies PresetMeta;
