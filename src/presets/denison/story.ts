import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "1941 年末に英国の空挺部隊向けに作られたスモックの迷彩。初期のものは、染料を太い刷毛で手描きしていた。1970 年代に DPM 柄のスモックに替わるまで使われた。",
    en: "The camouflage of the smock made for British airborne troops in late 1941. Early examples were painted by hand with broad brushes. It stayed in use until DPM smocks replaced it in the 1970s.",
  },
  trivia: {
    ja: "名前の由来とされるデニソン少佐については、当時の資料で裏付けが見つかっていない。",
    en: "No wartime document has been found to confirm the Major Denison after whom it is said to be named.",
  },
  sources: [camopedia("United_Kingdom"), wikipedia("Denison_smock")],
  related: ["brushstroke", "brush77ph", "dpm"],
} satisfies PresetStory;
