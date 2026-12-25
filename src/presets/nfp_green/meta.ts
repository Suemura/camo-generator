import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "NFP グリーン風 (オランダ)", en: "NFP Green-inspired (Netherlands)" },
  note: {
    ja: "2010 年代〜 8 色。四角い画素を使わず、丸みのある小斑の集まりだけで大小の塊を作る",
    en: "2010s– 8 colors. Small rounded specks, never square pixels, gather into shapes of every size",
  },
  country: "nl",
  group: "woodland",
  env: ["forest", "urban"],
  era: "2010s",
  svg: false,
} satisfies PresetMeta;
