import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "中国海軍が 1990 年代半ばに陸戦隊向けに導入した迷彩。当時の標準のウッドランド迷彩とほぼ同じ図案を、海向けの色に替えたもの。",
    en: "A camouflage introduced for Chinese marines in the mid-1990s. It uses essentially the same design as the standard woodland pattern of the time, recolored for the sea.",
  },
  trivia: {
    ja: "1999 年頃に、米軍の M81 を基にした別の青い迷彩へ置き換えられた。",
    en: "Around 1999 it was replaced by another blue camouflage, based on the US M81.",
  },
  sources: [camopedia("China")],
  related: ["pla_ripple", "pla99_navy"],
} satisfies PresetStory;
