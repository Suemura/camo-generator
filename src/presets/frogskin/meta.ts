import type { PresetMeta } from "@/data/presets-meta";

export default {
  // リバーシブルの表面。太平洋戦線のジャングル用
  label: { ja: "フロッグスキン風 (ジャングル面)", en: "Frog Skin-inspired (jungle side)" },
  note: { ja: "1942〜 5 色。丸い斑点", en: "1942– 5 colors. Round spots" },
  country: "us",
  group: "woodland",
  env: ["jungle", "forest"],
  era: "1940s",
  svg: false,
} satisfies PresetMeta;
