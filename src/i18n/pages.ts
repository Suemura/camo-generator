// 検索結果と共有時に出るページごとの情報。ビルド (tools/site-html.ts) が HTML に書き込み、画面は題名だけを使う。
import type { L10n, Lang } from "./types.ts";

export const SITE_URL = "https://camo-generator.suemura.app";

/** 日本語版の入口。Googlebot は言語を名乗らず "/" では英語しか見えないので、日本語の検索用に URL を分ける */
export const JA_PATH = "/ja";
export const isJaPath = (path: string) => path.replace(/\/$/, "") === JA_PATH;

interface PageText {
  title: L10n;
  description: L10n;
}

export const HOME: PageText = {
  title: {
    ja: "迷彩柄ジェネレーター - シームレステクスチャを無料で作成 | Camo Generator",
    en: "Camo Pattern Generator - Free Seamless Camouflage Textures",
  },
  description: {
    ja: "世界の迷彩 100 種類以上から柄を選び、色や大きさを変えて、つなぎ目のないシームレステクスチャとして保存できます。PNG・JPG・WebP 対応。登録不要、無料で、ブラウザだけで使えます。",
    en: "Pick from 100+ camouflage patterns, change the colors and scale, and save a seamless texture that tiles with no visible joins. PNG, JPG and WebP. Free, no sign-up, runs in your browser.",
  },
};

export const ABOUT: PageText = {
  title: {
    ja: "クレジット・ライセンス | Camo Generator",
    en: "Credits & Licenses | Camo Generator",
  },
  description: {
    ja: "Camo Generator で使っている素材とアルゴリズムの出典、商標、プライバシーについて。",
    en: "Asset and algorithm credits, trademark notes and privacy information for Camo Generator.",
  },
};

export interface Page extends PageText {
  /** ビルドで出すファイル。wrangler.jsonc の html_handling により拡張子なしの path で配信される */
  file: string;
  path: string;
  lang: Lang;
  /** 言語違いの同じページ (hreflang) */
  alternates?: Record<string, string>;
  /** 共有専用のページ。検索には出さない */
  shareOnly?: boolean;
  /** 共有時の画像 (1200 × 630)。省略時は共通の 1 枚 */
  image?: string;
}

const alternates = { en: "/", ja: JA_PATH, "x-default": "/" };

export const PAGES: Page[] = [
  { ...HOME, file: "index.html", path: "/", lang: "en", alternates },
  { ...HOME, file: "ja.html", path: JA_PATH, lang: "ja", alternates },
  { ...ABOUT, file: "about.html", path: "/about", lang: "en" },
];
