import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストラリア海軍が DPNU の後継として 2021 年秋から支給した、マルチカム系の専用迷彩。2015 年の調査をきっかけに開発された。",
    en: "A MultiCam-style camouflage made for the Royal Australian Navy, issued from the fall of 2021 to replace DPNU. It grew out of a survey conducted in 2015.",
  },
  trivia: {
    ja: "オリーブグリーンに濃い青と灰を混ぜた配色で、生地には燃えにくい加工が施されている。",
    en: "It blends olive green with dark blue and greys, and the fabric is fire-retardant.",
  },
  sources: [camopedia("Australia")],
  related: ["dpnu", "multicam"],
} satisfies PresetStory;
