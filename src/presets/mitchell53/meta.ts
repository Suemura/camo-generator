import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "ミッチェル風 (米海兵隊 1953 クラウド面)",
    en: "Mitchell-inspired (USMC 1953, clouds side)",
  },
  note: {
    ja: "1953 年〜 6 色。円弧の連なる雲形が、焦茶・タン・赤茶・オーカー・薄茶で重なり合い、隙間に淡緑の地がのぞく",
    en: "1953– 6 colors. Scalloped cloud shapes in dark brown, tan, red-brown, ochre and light brown overlap, with a pale green ground showing between them",
  },
  country: "us",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1950s",
  svg: false,
} satisfies PresetMeta;
