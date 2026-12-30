import type { PresetStory } from "@/data/preset-stories";
import { wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "画家ノーマン・ウィルキンソンが 1917 年に考えた船の塗装。船を隠すのではなく、向きと速さを読み違えさせて魚雷の狙いを外させる。",
    en: "A ship paint scheme devised in 1917 by the artist Norman Wilkinson. It did not hide the ship but misled observers about its heading and speed, to spoil a torpedo attack.",
  },
  trivia: {
    ja: "イギリスだけで商船 4,000 隻以上、軍艦約 400 隻に塗られた。敵に船の型を見分けられないように、図案は 1 隻ごとに変えられた。",
    en: "In Britain alone it was painted on more than 4,000 merchant ships and about 400 naval vessels. Each design was unique so that ship classes could not be recognized.",
  },
  sources: [wikipedia("Dazzle_camouflage")],
} satisfies PresetStory;
