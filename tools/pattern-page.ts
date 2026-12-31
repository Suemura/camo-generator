// 柄ごとの共有ページの中身。プリセットの一覧と "@/" の別名が要るので、site-html.ts が Vite 経由で読み込む
import { PRESET_STORIES } from "@/data/preset-stories";
import { PRESET_KEYS } from "@/data/presets-meta";
import { type Page, SITE_URL } from "@/i18n/pages";
import { patternTitle } from "@/i18n/pattern-page";
import type { Lang } from "@/i18n/types";
import { patternPath } from "@/lib/pattern-url";

const LANGS: Lang[] = ["en", "ja"];
/** 柄の由来だけでは、開くと何ができるのか分からない */
const OFFER = {
  ja: "色や大きさを変えて、無料で画像に保存できます。",
  en: "Change the colors and scale, then save it as an image for free.",
};

export const PATTERN_PAGES: Page[] = PRESET_KEYS.flatMap((key) =>
  LANGS.map((lang) => {
    const path = patternPath(key, lang);
    const { ja, en } = PRESET_STORIES[key].summary;
    return {
      title: patternTitle(key),
      description: { ja: ja + OFFER.ja, en: `${en} ${OFFER.en}` },
      file: `${path.slice(1)}.html`,
      path,
      lang,
      shareOnly: true,
      image: `${SITE_URL}/og/${key}.jpg`,
    };
  }),
);
