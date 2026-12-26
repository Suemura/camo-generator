import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "英国 Hyde Definition 社の商用デジタル迷彩。2008 年に試作され、2009 年に量産版が出た。グリーンゾーンは緑の多い土地に向けた配色。",
    en: "A commercial digital pattern by Hyde Definition of the UK, prototyped in 2008 and put into production in 2009. GreenZone is its colorway for green terrain.",
  },
  trivia: {
    ja: "細かい粒・角片・大きな面という 3 段階の粗さを重ね、近くでも遠くでも輪郭が崩れるように作られている。",
    en: "It layers three levels of coarseness, from fine specks to blocks to large areas, so that outlines break up both near and far.",
  },
  sources: [
    camopedia("Commercial_Camouflage_Patterns"),
    { label: "PenCott: About", url: "https://www.pencottcamo.com/about/" },
  ],
  related: ["nfp_green", "cadpat"],
} satisfies PresetStory;
