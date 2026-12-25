import type { PresetMeta } from "@/data/presets-meta";

export default {
  // NVA (東ドイツ国家人民軍) の Strichtarn。2 色の縦ダッシュのみの図案。
  // ストロークで構成される図案なので group は stroke (ブラッシュストロークと同じ軸)
  label: { ja: "シュトリヒタルン風 (東ドイツ)", en: "Strichtarn-inspired (East Germany)" },
  note: {
    ja: "1965〜1990 2 色。細い縦ダッシュ (レインパターン)",
    en: "1965–1990 2 colors. Thin vertical dashes (rain pattern)",
  },
  country: "dd",
  group: "stroke",
  env: ["forest", "transitional"],
  era: "1960s",
  svg: false,
} satisfies PresetMeta;
