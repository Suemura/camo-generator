import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "ドイツ連邦軍が 1960 年代半ばに導入した、雪に覆われた土地で服の上から着る白い外衣の柄。白地に、縁のぼけた針状の暗緑の斑を置く。",
    en: "Introduced by the West German Bundeswehr in the mid-1960s for white garments worn over the uniform on snow-covered ground. Needle-like dark green patches with blurred edges sit on white.",
  },
  trivia: {
    ja: "1960 年代の版は緑が明るく、柄もまばらだった。ここでは緑が暗く密になった 1980 年代の版を基にしている。フード付きポンチョは裏返すと白の無地になる。ドイツ TacGear 社の商用図案も Schneetarn の名で呼ばれるが、別の柄。",
    en: "The 1960s version used a lighter green, printed more sparsely; this preset follows the darker, denser 1980s version. The hooded poncho turns inside out to plain white. A commercial pattern by the German company TacGear is also called Schneetarn, but it is a different design.",
  },
  sources: [camopedia("Germany")],
  related: ["schneetarn"],
} satisfies PresetStory;
