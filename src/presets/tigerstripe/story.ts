import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "1960 年代、ベトナム戦争で南ベトナム軍の精鋭部隊が着て広まったジャングル迷彩。原型は、フランス軍のリザード迷彩を基に 1957 年に作られた海兵隊用の柄。",
    en: "A jungle pattern spread in the 1960s by elite South Vietnamese units in the Vietnam War. Its forerunner was a 1957 marine corps pattern based on French lizard camouflage.",
  },
  trivia: {
    ja: "名前の由来は虎の毛皮に似た縞。生地の多くは日本 (沖縄を含む) や韓国、台湾、タイで作られていた。",
    en: "It is named for its resemblance to a tiger's coat. Much of the fabric was made in Japan (including Okinawa), South Korea, Taiwan and Thailand.",
  },
  sources: [camopedia("Tiger_stripe"), wikipedia("Lizard_(camouflage)")],
} satisfies PresetStory;
