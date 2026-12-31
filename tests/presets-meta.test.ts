// 選択 UI (PresetPickerDrawer) はタグとサムネイルが全プリセットに揃っている前提で作られている。
// プリセットを足したときの付け忘れ (タグ無しで絞り込みから消える / 画像が 404 になる) を検出する。
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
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
  // 帰属表示の要る図案データ (README のクレジット節) を使う柄は、色替えの派生も含めて出典を持つ
  const NEED = ["jgsdf2", "dpm", "taz83"];

  it.each(PRESET_KEYS)("%s は、必要なときだけ出典を持つ", (key) => {
    const { src } = PRESETS[key] as { src?: string };
    const { credit } = PRESET_META[key];
    if (!NEED.includes(src ?? "")) expect(credit).toBeUndefined();
    else {
      expect(credit).toContain("https://commons.wikimedia.org/wiki/File:");
      expect(credit).toMatch(/CC BY \d|Open Government Licence/);
      expect(credit).toContain("modified");
    }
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
