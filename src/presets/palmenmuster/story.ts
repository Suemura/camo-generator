import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "第二次大戦中のドイツで武装親衛隊向けに作られた両面刷りの迷彩。スモックとヘルメットカバーに使われた。放射状に重なる細い葉を描いた模様が目印になる。",
    en: "A reversible pattern made for the Waffen-SS in Second World War Germany and used for smocks and helmet covers. Its mark is a motif of narrow leaves fanning out over one another.",
  },
  trivia: {
    ja: "椰子（Palmen）という呼び名は、戦後に収集家が付けたもの。",
    en: "The name Palmen (palm) was given by collectors after the war.",
  },
  sources: [camopedia("Germany_-_pre-1945"), wikipedia("German_World_War_II_camouflage_patterns")],
  related: ["platanenmuster"],
} satisfies PresetStory;
