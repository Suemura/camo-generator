// 検索エンジンと共有先が読む HTML。画面には出ないので、壊れても見た目では気づけない
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isJaPath, PAGES, SITE_URL } from "../src/i18n/pages";
import { pageHtml, sitemap } from "../tools/site-html";

const root = path.resolve(import.meta.dirname, "..");
const template = fs.readFileSync(path.join(root, "index.html"), "utf8");

describe("ページごとの HTML", () => {
  it.each(PAGES)("$path は自分の言語・題名・説明・正規 URL を持つ", (page) => {
    const html = pageHtml(template, page);
    expect(html).toContain(`<html lang="${page.lang}">`);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${page.path}" />`);
    expect(html).toContain(`content="${page.description[page.lang]}"`);
    expect(html).not.toMatch(/<!--page-|noindex/);
  });

  it("英語版と日本語版の入口は、互いを同じ組で指す", () => {
    const links = ["/", "/ja"].map((p) => {
      const page = PAGES.find((x) => x.path === p);
      if (!page) throw new Error(p);
      return pageHtml(template, page).match(/<link rel="alternate".*?>/g);
    });
    expect(links[0]).toHaveLength(3);
    expect(links[0]).toEqual(links[1]);
  });

  it("目印の無い index.html ではビルドを止める", () => {
    expect(() => pageHtml("<html></html>", PAGES[0])).toThrow();
  });

  it("サイトマップは全ページを載せ、robots.txt から辿れる", () => {
    for (const p of PAGES) expect(sitemap()).toContain(`<loc>${SITE_URL}${p.path}</loc>`);
    const robots = fs.readFileSync(path.join(root, "public/robots.txt"), "utf8");
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it("日本語版の入口だけを日本語固定と判定する", () => {
    expect(["/ja", "/ja/"].map(isJaPath)).toEqual([true, true]);
    expect(["/", "/about", "/jacket"].some(isJaPath)).toBe(false);
  });
});
