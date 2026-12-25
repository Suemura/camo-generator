import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 緑優勢版に続いて配備された褐色優勢版。形状は erdl と同一で刷り色だけが違う
  label: { ja: "ERDL 風 (米国 highland)", en: "ERDL-inspired (US, highland)" },
  note: {
    ja: "1968〜 4 色。ERDL の褐色優勢版",
    en: "1968– 4 colors. Brown-dominant ERDL",
  },
  country: "us",
  group: "woodland",
  env: ["jungle"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
