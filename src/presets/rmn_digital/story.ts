import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "マレーシア海軍が 2016 年 8 月に披露したデジタル迷彩。灰茶とオフホワイトに青を散らした配色を使う。",
    en: "A digital pattern shown by the Royal Malaysian Navy in August 2016. It scatters blue over grey-brown and off-white.",
  },
  trivia: {
    ja: "2024 年 5 月には、暗い灰色を基調にした後継の迷彩が発表された。",
    en: "A successor based on darker greys was announced in May 2024.",
  },
  sources: [
    camopedia("Malaysia"),
    {
      label: "Royal Malaysian Navy (X, 2016-08-26)",
      url: "https://x.com/tldm_rasmi/status/769114030170439680",
    },
    {
      label: "Malaysian Defence",
      url: "https://www.malaysiandefence.com/new-operational-camo-for-rmn/",
    },
  ],
} satisfies PresetStory;
