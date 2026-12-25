import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "陸上自衛隊の最初の迷彩服の柄。採用時期は資料により 1960 年代後半とも 1970 年代初めともされる。1990 年代に、斑点柄の 2 型へ替わった。",
    en: "The pattern of the Japan Ground Self-Defense Force's first camouflage uniform. Sources date its adoption to either the late 1960s or the early 1970s. The dotted Type 2 replaced it in the 1990s.",
  },
  trivia: {
    ja: "北海道に多い熊笹と赤土に溶け込む色とされ、「熊笹迷彩」の名で知られる。海外の収集家は、尖った形から「ファング (牙)」と呼ぶことがある。",
    en: "Its colors are said to suit the bamboo grass (kumazasa) and red soil of Hokkaido, and Japanese enthusiasts call it “kumazasa camo”. Collectors abroad sometimes call it “Fang”.",
  },
  sources: [
    {
      label: "Wikipedia (ja): 迷彩服1型",
      url: "https://ja.wikipedia.org/wiki/%E8%BF%B7%E5%BD%A9%E6%9C%8D1%E5%9E%8B",
    },
    {
      label: "ナナシノミコト: 陸上自衛隊 旧迷彩作業服",
      url: "https://nanashinomikoto.com/%e7%86%8a%e7%ac%b9%e6%9f%84%e3%81%a8%e5%86%b7%e6%88%a6%e6%9c%9f-%ef%bd%9e-%e9%99%b8%e4%b8%8a%e8%87%aa%e8%a1%9b%e9%9a%8a-%e6%97%a7%e8%bf%b7%e5%bd%a9%e4%bd%9c%e6%a5%ad%e6%9c%8d-%e3%83%8e%e3%83%bc",
    },
    {
      label: "Wikipedia (ja): 迷彩服2型",
      url: "https://ja.wikipedia.org/wiki/%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B",
    },
    camopedia("Japan"),
  ],
  related: ["jgsdf2"],
} satisfies PresetStory;
