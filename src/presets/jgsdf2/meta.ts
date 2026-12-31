import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "陸自迷彩 2 型風", en: "JGSDF Type 2-inspired" },
  note: { ja: "1991〜 4 色。有機形状 + 斑点", en: "1991– 4 colors. Organic shapes + spots" },
  country: "jp",
  group: "woodland",
  env: ["forest"],
  era: "1990s",
  svg: false,
  credit:
    'Pattern derived from "迷彩服2型の迷彩パターン.jpg" by Crescent moon at Japanese Wikipedia, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), modified. https://commons.wikimedia.org/wiki/File:%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B%E3%81%AE%E8%BF%B7%E5%BD%A9%E3%83%91%E3%82%BF%E3%83%BC%E3%83%B3.jpg',
} satisfies PresetMeta;
