import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ソ連軍が 1968 年に導入した、偵察部隊や空挺部隊などが使うつなぎ服の迷彩。階段状の明るい斑で、人の輪郭を崩す。",
    en: "Introduced by the Soviet army in 1968 on coveralls for reconnaissance, airborne and similar troops. Bright stair-stepped patches break up the human outline.",
  },
  trivia: {
    ja: "「ベリョースカ」は白樺の意味で、「太陽のうさぎ (木漏れ日)」の愛称もある。初期の服は、裏面が暗視装置対策とされる格子柄だった。",
    en: "“Berezka” means birch; another nickname is “sun bunnies”, after dappled sunlight. Early suits had a grid print on the reverse, reputedly to counter night vision.",
  },
  sources: [camopedia("USSR"), wikipedia("Kamuflirovannyi_Letnyi_Maskirovochnyi_Kombinezon")],
  related: ["desert_night"],
} satisfies PresetStory;
