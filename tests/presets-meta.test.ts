// 選択 UI (PresetPickerDrawer) はタグとサムネイルが全プリセットに揃っている前提で作られている。
// プリセットを足したときの付け忘れ (タグ無しで絞り込みから消える / 画像が 404 になる) を検出する。
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LINKS } from "../src/app/about-links";
import { PRESETS } from "../src/core/camo.js";
import { COUNTRY_LABEL } from "../src/data/countries";
import { PRESET_STORIES, relatedPresets } from "../src/data/preset-stories";
import {
  ALL_ENVS,
  ALL_ERAS,
  PRESET_GROUPS,
  PRESET_KEYS,
  PRESET_META,
} from "../src/data/presets-meta";
import { LANGS } from "../src/i18n/types";

const THUMB_DIR = path.resolve(import.meta.dirname, "../public/thumbs");

describe("PRESET_META", () => {
  it("生成コアの PRESETS と過不足なく一致する", () => {
    expect([...PRESET_KEYS].sort()).toEqual(Object.keys(PRESETS).sort());
  });

  it.each(PRESET_KEYS)("%s に 4 軸のタグが揃っている", (key) => {
    const m = PRESET_META[key];
    expect(m.env.length).toBeGreaterThan(0);
    for (const e of m.env) expect(ALL_ENVS).toContain(e);
    expect(ALL_ERAS).toContain(m.era);
    expect(COUNTRY_LABEL[m.country]?.ja).toBeTruthy();
    expect(COUNTRY_LABEL[m.country]?.en).toBeTruthy();
    expect(PRESET_GROUPS.map((g) => g.key)).toContain(m.group);
  });

  it.each(PRESET_KEYS)("%s の label / note が ja / en とも埋まっている", (key) => {
    const m = PRESET_META[key];
    for (const lang of LANGS) {
      expect(m.label[lang].trim()).not.toBe("");
      expect(m.note[lang].trim()).not.toBe("");
    }
    // 「〜風」規約 (商標・公式図案の複製ではない) は英語では "-inspired"
    expect(m.label.ja).toMatch(/風/);
    expect(m.label.en).toMatch(/inspired/);
  });
});

describe("出典の表示 (credit)", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const sources = fs.readdirSync(path.join(root, "src/core")).filter((f) => f.endsWith("src.js"));
  // README のクレジット節: 前半が帰属表示の要る図案データ、後半がパブリックドメインと CC0
  const named = (text: string) => [...text.matchAll(/src\/core\/(\w+src\.js)/g)].map((m) => m[1]);
  const LICENSE: Record<string, string[]> = {
    jgsdf2: [LINKS.wikimediaJgsdfType2, LINKS.ccBy30],
    dpm: [LINKS.wikimediaDpm, LINKS.ogl10],
    taz83: [LINKS.wikimediaTaz83, LINKS.ccBy20],
  };

  it.each(["README.md", "README.en.md"])("%s に、同梱する図案データの出典がすべてある", (file) => {
    const credits = fs
      .readFileSync(path.join(root, file), "utf8")
      .split(/^## (?:クレジット|Credits)$/m)[1];
    expect([...new Set(named(credits))].sort()).toEqual(sources.sort());
    const need = named(
      credits.split(/^(?:次の図案データは|The following source pattern files).*$/m)[0],
    );
    expect(need.sort()).toEqual(
      Object.keys(LICENSE)
        .map((k) => `${k}src.js`)
        .sort(),
    );
  });

  it.each(PRESET_KEYS)("%s は、必要なときだけ出典を持つ", (key) => {
    const { src } = PRESETS[key] as { src?: string };
    const { credit } = PRESET_META[key];
    const links = LICENSE[src ?? ""];
    if (!links) return expect(credit).toBeUndefined();
    for (const url of links) expect(credit).toContain(url);
    expect(credit).toContain("modified");
  });
});

describe("PRESET_STORIES (由来の説明)", () => {
  it("全プリセットに過不足なく説明がある", () => {
    // 足りないときは src/presets/<key>/story.ts を書く (docs/04-add-preset.md §2)
    expect(Object.keys(PRESET_STORIES).sort()).toEqual([...PRESET_KEYS].sort());
  });

  it.each(PRESET_KEYS)("%s の説明が二言語で埋まり、出典がある", (key) => {
    const s = PRESET_STORIES[key];
    for (const lang of LANGS) {
      expect(s.summary[lang].trim()).not.toBe("");
      expect(s.trivia[lang].trim()).not.toBe("");
    }
    expect(s.sources.length).toBeGreaterThan(0);
    for (const src of s.sources) {
      expect(src.label.trim()).not.toBe("");
      expect(new URL(src.url).protocol).toBe("https:");
    }
  });

  it.each(PRESET_KEYS)("%s の関連する迷彩は重複せず、相互に参照する", (key) => {
    const related = relatedPresets(key);
    expect(new Set(related).size).toBe(related.length);
    expect(related).not.toContain(key);
    for (const r of related) {
      expect(PRESET_KEYS).toContain(r);
      expect(relatedPresets(r)).toContain(key);
    }
  });
});

describe("サムネイル (public/thumbs)", () => {
  const files = fs.readdirSync(THUMB_DIR);

  it.each(PRESET_KEYS)("%s.jpg が存在する", (key) => {
    // 欠けていたら node tools/gen-thumbs.mjs (docs/04-add-preset.md)
    expect(files).toContain(`${key}.jpg`);
  });

  it("削除済みプリセットの孤児ファイルが残っていない", () => {
    const orphans = files.filter(
      (f) => !(PRESET_KEYS as string[]).includes(f.replace(/\.jpg$/, "")),
    );
    expect(orphans).toEqual([]);
  });
});
