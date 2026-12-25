import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "オーストリア連邦軍が 1957 年に導入した戦闘服 Kampfanzug 57 の迷彩。それまでの制服 M 56 が、1956 年のハンガリー動乱に伴う出動で実戦に向かないと分かったことがきっかけだった。",
    en: "The camouflage of the Kampfanzug 57, the combat suit the Austrian army introduced in 1957. The earlier M 56 uniform had proved ill-suited to field use during the 1956 deployment prompted by the Hungarian uprising.",
  },
  trivia: {
    ja: "服の内側は白く、裏返すと冬の迷彩服になった。第二次大戦期のドイツの「エルプセンムスター（豆柄）」の影響を受けているが、その原図を基にしたものではないとされる。",
    en: "The inside was white, so the suit could be reversed for winter camouflage. The pattern was influenced by Germany's wartime “Erbsenmuster” (pea pattern) but is said not to be based on the original drawings.",
  },
  sources: [
    {
      label: "Bundesheer: Uniformen seit 1957",
      url: "https://www.bmlv.gv.at/abzeichen/uniformen_1957.shtml",
    },
    camopedia("Austria"),
  ],
} satisfies PresetStory;
