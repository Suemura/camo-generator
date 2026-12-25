import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "エルプセンムスター 44 風 (ドイツ)", en: "Erbsenmuster 44-inspired (Germany)" },
  note: {
    ja: "1944 年。小さな丸斑が全面に並び、下の塊に応じて斑の色が切り替わる。通称ピードット",
    en: "1944. Small round dots cover everything and change color with the patch beneath. Nicknamed pea dot",
  },
  country: "de",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1940s",
  svg: false,
} satisfies PresetMeta;
