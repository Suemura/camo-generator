import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ソ連が 1938 年に導入し、最初に量産した迷彩服とされる MKK の柄。狙撃兵・工兵・空挺・偵察などの部隊が第二次世界大戦を通じて使った。",
    en: "The pattern of the MKK, introduced in 1938 and described as the first mass-produced Soviet camouflage uniform. Snipers, engineers, airborne and reconnaissance units used it through the Second World War.",
  },
  trivia: {
    ja: "MKK は服の名前で、柄は形から「アメーバ」と呼ばれる。配色は工場によって違い、季節向けの版もあったとみられる。これはカーキ地に赤褐色の版にあたる。登場の時期は資料で割れ、アメーバ形の柄自体は 1920 年代の迷彩服にもあったとする資料もある。",
    en: "MKK names the garment; the pattern is called “amoeba” for its shapes. Colors varied by factory, and evidence suggests seasonal versions as well; this is the red-brown on khaki version. Sources differ on its origin, and one traces amoeba shapes to camouflage robes of the 1920s.",
  },
  sources: [
    camopedia("USSR"),
    {
      label: "Istochnik: Camouflage Uniforms",
      url: "https://istochnik.us/camouflage-uniforms/",
    },
  ],
  related: ["ttsmkk44"],
} satisfies PresetStory;
