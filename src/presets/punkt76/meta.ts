import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: {
    ja: "プンクトムスター風 (西ドイツ 1976 年試験)",
    en: "Punktmuster-inspired (West Germany, 1976 trials)",
  },
  note: {
    ja: "1976 年の試験のみで不採用。5 色。大きな色面の境目が、不揃いな丸い点の大きさと密度だけで移り変わる",
    en: "1976– trials only, never adopted. 5 colors. Large areas blend into one another through nothing but the size and density of uneven round dots",
  },
  country: "de",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1970s",
  svg: false,
  colorNames: { ダークブルーグリーン: "Dark Blue Green", オリーブブラウン: "Olive Brown" },
} satisfies PresetMeta;
