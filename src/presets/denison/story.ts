import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "英国の空挺部隊向けのスモックに使われた筆跡迷彩。導入は 1941 年末とも 1942 年ともいわれる。初期のものは、染料を太い刷毛で手描きしたとされる。1970 年代に DPM 柄のスモックへ替わるまで使われた。",
    en: "A brushstroke camouflage used on the smock of British airborne troops, dated by different sources to late 1941 or 1942. Early examples are said to have been painted by hand with broad brushes. DPM smocks replaced it in the 1970s.",
  },
  trivia: {
    ja: "名前の由来とされるデニソン少佐については、当時の資料で裏付けが見つかっていない。",
    en: "No wartime document has been found to confirm the Major Denison after whom it is said to be named.",
  },
  sources: [camopedia("United_Kingdom"), wikipedia("Denison_smock")],
  related: ["brushstroke", "brush77ph", "dpm"],
} satisfies PresetStory;
