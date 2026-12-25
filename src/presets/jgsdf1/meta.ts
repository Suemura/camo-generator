import type { PresetMeta } from "@/data/presets-meta";

export default {
  label: { ja: "陸自迷彩 1 型風 (熊笹迷彩)", en: "JGSDF Type 1-inspired" },
  // 採用年は資料で食い違うので書かない。era は、基準にした後期の布が広く使われた年代
  note: {
    ja: "4 色。笹の葉や牙のように尖った塊が横へ流れて枝分かれする。後期の布が基準",
    en: "4 colors. Pointed, fang-like shapes branch and run sideways. Based on the later print",
  },
  country: "jp",
  group: "woodland",
  env: ["forest", "transitional"],
  era: "1980s",
  svg: false,
} satisfies PresetMeta;
