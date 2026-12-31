import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "TAZ 83 アルペンフラージュ風", en: "TAZ 83 Alpenflage-inspired" },
  note: {
    ja: "1983〜 6 色。鮮やかな赤、下向きの毛羽、白い小斑",
    en: "1983– 6 colors. Vivid red, downward fringes, small white spots",
  },
  country: "ch",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1980s",
  svg: false,
  credit:
    'Pattern derived from "Alpenflage pants - front (14439007577).jpg" by Andrew Toskin, CC BY 2.0 (https://creativecommons.org/licenses/by/2.0/), modified. https://commons.wikimedia.org/wiki/File:Alpenflage_pants_-_front_(14439007577).jpg',
} satisfies PresetMeta;
