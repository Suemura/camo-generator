// 迷彩の検索: 思いついた言葉で見つかり、関係のない柄は混ざらない
import { describe, expect, it } from "vitest";
import { COUNTRY_ALIAS, COUNTRY_LABEL } from "../src/data/countries";
import { PRESET_KEYS, PRESET_META } from "../src/data/presets-meta";
import { searchPresets } from "../src/lib/preset-search";

const of = (country: string) => PRESET_KEYS.filter((k) => PRESET_META[k].country === country);

describe("迷彩の検索", () => {
  it("空なら全件", () => {
    expect(searchPresets("")).toEqual(PRESET_KEYS);
    expect(searchPresets(" 　・")).toEqual(PRESET_KEYS);
  });
  it.each([
    ["アメリカ", "us"],
    ["米国", "us"],
    ["イギリス", "uk"],
    ["ロシア", "ru"],
    ["自衛隊", "jp"],
    ["Japanese", "jp"],
  ])("国の呼び方: %s", (q, country) => {
    expect(searchPresets(q)).toEqual(expect.arrayContaining(of(country)));
  });
  it.each([
    ["ＭＡＲＰＡＴ", "marpat"],
    ["まるちかむ", "multicam"],
    ["ﾌﾚｯｸﾀｰﾝ", "flecktarn"],
    ["M-81", "woodland"],
    ["TAZ90", "taz90"],
    ["tiger stripe", "tigerstripe"],
    ["日本 デジタル", "jasdf_digital"],
    ["80年代", "woodland"],
    ["tarn", "schneetarn"],
  ])("表記の揺れ・複数の語: %s", (q, key) => {
    expect(searchPresets(q)).toContain(key);
  });
  it("短い英字は単語の途中に当てない (Brushstroke や Australia の us)", () => {
    const hits = searchPresets("us");
    expect(hits).toEqual(expect.arrayContaining(of("us")));
    expect(hits).not.toContain("brushstroke");
    expect(hits).not.toContain("auscam");
  });
  it("環境の長い英語ラベルでウッドランド以外が並ばない", () => {
    expect(searchPresets("woodland")).not.toContain("cadpat_ar");
    expect(searchPresets("woodland").length).toBeLessThan(PRESET_KEYS.length / 2);
  });
  it("でたらめな語は 0 件", () => {
    expect(searchPresets("qqqqzzzz")).toEqual([]);
  });
  it("別名は表示名のある国にだけ付く", () => {
    for (const k of Object.keys(COUNTRY_ALIAS)) expect(COUNTRY_LABEL).toHaveProperty(k);
  });
});
