import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "デンマーク軍初の砂漠版 M/84。エチオピアとエリトリアでの国連平和維持活動に派遣された部隊に支給された。",
    en: "Denmark's first desert version of M/84, issued to troops sent on the UN peacekeeping mission in Ethiopia and Eritrea.",
  },
  trivia: {
    ja: "支給の時期は資料により 1999 年と 2000 年に分かれる。改良されて 2001 年の M/01 になった。",
    en: "Sources differ on whether it was issued in 1999 or 2000. It was refined into the M/01 in 2001.",
  },
  sources: [wikipedia("M84_camouflage_pattern"), camopedia("Denmark")],
  related: ["m84", "m01dk"],
} satisfies PresetStory;
