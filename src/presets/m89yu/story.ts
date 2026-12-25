import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ユーゴスラビア人民軍 (JNA) の 5 色迷彩で、通称は「オークリーフ」（オークの葉）。1989 年に作られ、1990 年に支給が始まった。連邦の解体後もセルビア側の部隊が 2003 年ごろまで使った。",
    en: "A five-color pattern of the Yugoslav People's Army (JNA), nicknamed “oak leaf”. It was designed in 1989 and first issued in 1990. After the federation broke up, Serbian forces kept using it until around 2003.",
  },
  trivia: {
    ja: "1993 年に採用された M93 は新しい型の野戦服で、柄は M89 と同じ版で刷られている。軍用のほかに、内務省 (MUP) の特別警察が着た青い配色もあった。",
    en: "The M93, adopted in 1993, was a new series of field uniforms printed from the same screens as the M89. There was also a blue version, worn by the Interior Ministry (MUP) special police.",
  },
  sources: [
    camopedia("Yugoslavia"),
    camopedia("Serbia"),
    {
      label: "Joint Forces News: Serbian M-MDU-10 Camo",
      url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
    },
  ],
} satisfies PresetStory;
