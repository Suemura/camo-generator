import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ザイール（現コンゴ民主共和国）軍の豹柄迷彩。カマニョラ部隊が着たことで知られる。登場時期は、1970 年代とする資料と 1970 年代後半とする資料があり、1990 年代まで使われた。",
    en: "Leopard-print camouflage of the armed forces of Zaire (now the Democratic Republic of the Congo), best known from the Kamanyola unit. Sources date its introduction to the 1970s or the late 1970s, and it stayed in use into the 1990s.",
  },
  trivia: {
    ja: "初期の布はベルギー製とされ、後にはアジア製も使われた。似た豹柄はチャドやリビア向けにも作られたが、ザイールのものは茶色が多く、全体に暗い。",
    en: "Early versions are said to have been made in Belgium, with later ones coming from Asia. Similar leopard prints were made for Chad and Libya, but the Zairean one uses more brown and is darker overall.",
  },
  sources: [
    camopedia("Zaire"),
    {
      label: "ICUS Camouflage Index",
      url: "https://camouflageindex.camouflagesociety.org/index-2.html",
    },
  ],
} satisfies PresetStory;
