import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "陸上自衛隊が 1991 年から導入した迷彩。それまで主に空挺部隊などに限られていた迷彩服が、これを機に部隊全体へ広まった。",
    en: "Introduced by the Japan Ground Self-Defense Force in 1991. Camouflage uniforms, first issued only to airborne troops, became standard across most of the force at this point.",
  },
  trivia: {
    ja: "丸い斑点を重ねる作りはドイツのフレックターンを基にしたとされる。海外の収集家の間では「Jieitai (自衛隊)」と呼ばれる。",
    en: "Its dotted structure is said to be based on German Flecktarn. Collectors abroad call it “Jieitai”, Japanese for “Self-Defense Forces”.",
  },
  sources: [camopedia("Japan")],
} satisfies PresetStory;
