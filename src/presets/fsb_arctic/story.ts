import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ロシア連邦保安庁の国境警備局が、アルハンゲリスクなど北極圏で活動する部隊に支給した雪と氷のための迷彩。2012〜2013 年頃に導入されたとされる。",
    en: "Issued by the Border Service of Russia's Federal Security Service to units in Arctic regions such as Arkhangelsk, for snow and ice. It is said to date from around 2012–2013.",
  },
  trivia: {
    ja: "氷のような青みを帯びた白い版と、全体に灰色の版が出回っている。布や製造元の違いによるらしい。ここでは、部隊の写真で多く見られる青みの版を元にした。",
    en: "Some versions look white with an icy blue tone, others quite grey, probably because of different fabrics or makers. This one follows the bluish version, the one most often seen in photos of the units.",
  },
  sources: [
    camopedia("Russia"),
    {
      label: "forma-odezhda.com: Ратник-Арктика",
      url: "https://forma-odezhda.com/encyclopedia/forma-dlya-pogranichnikov-ratnik-arktika/",
    },
  ],
  related: ["emr"],
} satisfies PresetStory;
