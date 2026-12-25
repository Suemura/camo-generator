import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "航空自衛隊が 2009 年頃 (資料により「2000 年代後半」) から使う、灰色が基調のデジタル迷彩。格納庫やコンクリートの滑走路がある航空基地の中での効果も考えて開発されたとされる。",
    en: "A grey digital pattern worn by the Japan Air Self-Defense Force since about 2009 (one source says only “the late 2000s”). It is said to have been developed with air bases in mind, with their hangars and concrete runways.",
  },
  trivia: {
    ja: "自衛隊で最初のピクセル柄の迷彩とされる。日本語版 Wikipedia によれば、迷彩服ではなく「作業服改」という作業服の扱い。防衛装備庁の公示にも「作業服改，空」の品名があるが、柄までは書かれていない。",
    en: "It is regarded as the first pixelated camouflage in the Self-Defense Forces. According to Japanese Wikipedia, the outfit is classed as a work uniform (sagyōfuku-kai), not a camouflage uniform. A notice from the Acquisition, Technology & Logistics Agency lists an item named “sagyōfuku-kai, Air” but does not mention its pattern.",
  },
  sources: [
    camopedia("Japan"),
    {
      label: "Arms Web: 航空自衛隊スタイリングカタログ",
      url: "https://armsweb.jp/report/2549.html",
    },
    {
      label: "Wikipedia (ja): 航空自衛隊の個人装備",
      url: "https://ja.wikipedia.org/wiki/%E8%88%AA%E7%A9%BA%E8%87%AA%E8%A1%9B%E9%9A%8A%E3%81%AE%E5%80%8B%E4%BA%BA%E8%A3%85%E5%82%99",
    },
    {
      label: "防衛装備庁公示第 268 号 (2025)",
      url: "https://www.mod.go.jp/atla/souhon/supply/kouji/koubo/06-kouji-268.pdf",
    },
  ],
} satisfies PresetStory;
