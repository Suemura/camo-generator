import type { PresetStory } from "@/data/preset-stories";
import { camopedia, wikipedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ポルトガル軍がアフリカの植民地戦争（1961〜1974 年）の時期から使った迷彩。フランスのリザード迷彩を手本にしながら、縞の向きを横から縦に変えている。",
    en: "Used by Portuguese forces from the period of the African colonial wars (1961–1974). It draws on French lizard camouflage but turns the stripes from horizontal to vertical.",
  },
  trivia: {
    ja: "M1964 のほか、収集家の間では M1963 とも呼ばれる。縦にした理由がフランスとの区別だったのかは分かっていない。色は時期で違い、ここでは砂色の地の布に合わせた。",
    en: "Besides M1964, collectors often call it M1963. Whether the stripes were turned to set it apart from the French design is unknown. Colors varied between printings; this preset follows a cloth with a sand ground.",
  },
  sources: [camopedia("Portugal"), wikipedia("Lizard_(camouflage)")],
  related: ["lizard"],
} satisfies PresetStory;
