// 検索エンジンと共有先に向けて、index.html からページごとの HTML とサイトマップを作る Vite プラグイン。
// JS を実行しないクローラー (多くの SNS など) は初期 HTML しか読まないので、題名や説明は画面側では足せない。
import { fileURLToPath } from "node:url";
import { type Plugin, runnerImport } from "vite";
import { PAGES, type Page, SITE_URL } from "../src/i18n/pages.ts";
import { presetKeys } from "./gen-presets.mjs";
import { ogImages } from "./og-image.mjs";

const HEAD = "<!--page-head-->";
const NOSCRIPT = "<!--page-noscript-->";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function pageHtml(template: string, page: Page): string {
  for (const mark of [HEAD, NOSCRIPT, '<html lang="en">'])
    if (!template.includes(mark)) throw new Error(`index.html に ${mark} がありません`);
  const title = esc(page.title[page.lang]);
  const description = esc(page.description[page.lang]);
  const url = SITE_URL + page.path;
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    // 編集内容はクエリに載る。無数の組み合わせが別ページ扱いにならないよう、入口に集約する。
    // 共有専用のページは代わりに検索から外す。正規 URL (og:url も) を書くと、共有先によっては
    // 貼った URL の代わりにそちらを読み、設定の抜けたリンクや共通の画像になる
    page.shareOnly
      ? `<meta name="robots" content="noindex" />`
      : `<link rel="canonical" href="${url}" />`,
    ...Object.entries(page.alternates ?? {}).map(
      ([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${SITE_URL}${path}" />`,
    ),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Camo Generator" />`,
    `<meta property="og:locale" content="${page.lang === "ja" ? "ja_JP" : "en_US"}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    ...(page.shareOnly ? [] : [`<meta property="og:url" content="${url}" />`]),
    `<meta property="og:image" content="${page.image ?? `${SITE_URL}/og.jpg`}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  // 検索結果に出るサイト名。Google はドメイン直下のページだけを見る
  if (page.path === "/")
    head.push(
      `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Camo Generator",
        alternateName: "迷彩柄ジェネレーター",
        url: `${SITE_URL}/`,
      })}</script>`,
    );
  const needsJs =
    page.lang === "ja"
      ? "利用するには JavaScript を有効にしてください。"
      : "Please enable JavaScript to use this app.";
  return template
    .replace('<html lang="en">', `<html lang="${page.lang}">`)
    .replace(HEAD, () => head.join("\n    "))
    .replace(
      NOSCRIPT,
      () => `<noscript><h1>${title}</h1><p>${description}</p><p>${needsJs}</p></noscript>`,
    );
}

export function sitemap(): string {
  const urls = PAGES.map((p) => `  <url><loc>${SITE_URL}${p.path}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** 柄ごとの共有ページ。プリセットの一覧を通すので、設定ファイルの読み込み時ではなく使うときに読む */
async function patternPages(alias: Record<string, string>): Promise<Page[]> {
  const entry = fileURLToPath(new URL("./pattern-page.ts", import.meta.url));
  const { module } = await runnerImport<typeof import("./pattern-page.ts")>(entry, {
    resolve: { alias },
    logLevel: "error",
  });
  return module.PATTERN_PAGES;
}

export function siteHtml(alias: Record<string, string>): Plugin {
  let build = false;
  return {
    name: "site-html",
    enforce: "post",
    configResolved(config) {
      build = config.command === "build";
    },
    // 開発サーバー用。ビルドでは 1 つの index.html から複数作るので generateBundle で行う
    async transformIndexHtml(html, ctx) {
      if (build) return;
      const path = (ctx.originalUrl ?? "/").replace(/[?#].*/, "").replace(/(.)\/$/, "$1");
      const pages = /\/p\//.test(path) ? await patternPages(alias) : PAGES;
      return pageHtml(html, pages.find((p) => p.path === path) ?? PAGES[0]);
    },
    async generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (index?.type !== "asset") throw new Error("index.html がビルド結果にありません");
      const template = String(index.source);
      const patterns = await patternPages(alias);
      for (const page of [...PAGES, ...patterns]) {
        const source = pageHtml(template, page);
        if (page.file === "index.html") index.source = source;
        else this.emitFile({ type: "asset", fileName: page.file, source });
      }
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap() });
      for (const [key, source] of await ogImages(presetKeys().presets))
        this.emitFile({ type: "asset", fileName: `og/${key}.jpg`, source });
    },
  };
}
