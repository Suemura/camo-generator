import type { PresetMeta } from "@/data/presets-meta";

export default {
  // 南ベトナム軍が起源で米軍特殊部隊が現地調達して広まった。country は現地製である南ベトナム側を採る
  label: { ja: "タイガーストライプ風", en: "Tigerstripe-inspired" },
  note: {
    ja: "1960 年代〜 4 色。横に流れる縞",
    en: "1960s– 4 colors. Horizontally flowing stripes",
  },
  country: "vn",
  group: "stroke",
  env: ["jungle"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
