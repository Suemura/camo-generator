import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "第二次世界大戦中のドイツが最後に開発した迷彩。1945 年に、ごく限られた数だけが部隊へ支給された。赤外線による探知への対策も意図していたとされる。",
    en: "The last camouflage Germany developed during World War II, issued to units in very limited numbers in 1945. It is said to have been intended to counter infrared detection as well.",
  },
  trivia: {
    ja: "名前は、考案者とされるライバー兄弟に由来する。戦後は西ドイツとベルギーも採用を検討して一定数の制服を作ったが、どちらも全面的な採用には至らなかった。",
    en: "It is named after the Leiber brothers, who are credited with the design. After the war both West Germany and Belgium considered it and had uniforms made, but neither adopted it across its forces.",
  },
  sources: [wikipedia("Leibermuster"), camopedia("Germany_(Third_Reich)")],
  related: ["taz83"],
} satisfies PresetStory;
