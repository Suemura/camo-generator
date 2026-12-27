// 迷彩の検索 (入口の棚とピッカーで共通)。表記の揺れと国の別名を吸収し、思いついた言葉のまま探せるようにする
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_ALIAS, COUNTRY_LABEL } from "@/data/countries";
import { PRESET_STORIES } from "@/data/preset-stories";
import {
  ENV_LABEL,
  ENV_SHORT,
  ERA_LABEL,
  PRESET_GROUPS,
  PRESET_KEYS,
  PRESET_META,
  type PresetEnv,
} from "@/data/presets-meta";
import type { L10n } from "@/i18n/types";

/** 使用環境の別名。英語の長いラベル (temperate woodland) はウッドランド系以外にも当たるので使わない */
const ENV_ALIAS: Record<PresetEnv, string> = {
  forest: "温帯",
  jungle: "密林 熱帯 tropical",
  arid: "デザート arid",
  urban: "都市 アーバン city",
  marine: "オーシャン maritime ocean coastal",
  snow: "冬季 スノー winter arctic",
  transitional: "マルチ multi",
};

/** 全角・半角、大文字・小文字、ひらがな・カタカナの違いをなくす */
const fold = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

const SEPARATOR = /[^\p{L}\p{N}ー]+/u;
const words = (s: string) => fold(s).split(SEPARATOR).filter(Boolean);

interface Entry {
  /** 区切りを詰めた文字列。項目の間だけ空白を残す */
  text: string;
  /** 各単語から項目の終わりまでを詰めたもの。短い英数字を単語の頭だけに当てるため */
  heads: string[];
}

function entry(fields: string[]): Entry {
  const split = fields.map(words);
  return {
    text: split.map((w) => w.join("")).join(" "),
    heads: split.flatMap((w) => w.map((_, i) => w.slice(i).join(""))),
  };
}

const both = (l: L10n | undefined) => (l ? [l.ja, l.en] : []);

const byMeta = new Map<PresetKey, Entry>();
const byStory = new Map<PresetKey, Entry>();
function lookup(
  cache: Map<PresetKey, Entry>,
  key: PresetKey,
  fields: (k: PresetKey) => string[],
): Entry {
  let e = cache.get(key);
  if (!e) {
    e = entry(fields(key));
    cache.set(key, e);
  }
  return e;
}

const metaFields = (k: PresetKey) => {
  const m = PRESET_META[k];
  return [
    ...both(m.label),
    ...both(m.note),
    ...both(COUNTRY_LABEL[m.country]),
    ...(COUNTRY_ALIAS[m.country] ?? "").split(" "),
    ...m.env.flatMap((e) => [ENV_LABEL[e].ja, ENV_SHORT[e].en, ...ENV_ALIAS[e].split(" ")]),
    ...both(ERA_LABEL[m.era]),
    ...both(PRESET_GROUPS.find((g) => g.key === m.group)?.label),
  ];
};
const storyFields = (k: PresetKey) => [
  ...metaFields(k),
  ...both(PRESET_STORIES[k].summary),
  ...both(PRESET_STORIES[k].trivia),
];

/** 国名・別名。長いものから照らす */
const COUNTRY_NAMES = [
  ...new Set(
    Object.keys(COUNTRY_LABEL).flatMap((c) => [
      ...both(COUNTRY_LABEL[c]).flatMap((l) => l.split("/")),
      ...(COUNTRY_ALIAS[c] ?? "").split(" "),
    ]),
  ),
]
  .map((s) => words(s).join(""))
  .filter((s) => s.length > 1)
  .sort((a, b) => b.length - a.length);

const known = (term: string) =>
  PRESET_KEYS.some((k) => hit(lookup(byMeta, k, metaFields), term, k));

/**
 * 検索語を照らし合わせる単位に分ける。日本語は区切らずに打つので、「アメリカ海兵隊」は国名の後ろで、
 * 「米国の迷彩」は「の」で切る。どの柄にも当てはまる「迷彩」は条件にしない。
 */
function termsOf(q: string): string[] {
  return q
    .split(/[\s、,，・]+|の/)
    .map((s) =>
      words(s)
        .join("")
        .replace(/(迷彩服?|camo(uflage)?)$/, ""),
    )
    .flatMap((term) => {
      if (!term || known(term)) return [term];
      const bare = term.replace(/[軍風柄]$/, "");
      if (bare && known(bare)) return [bare];
      const name = COUNTRY_NAMES.find((n) => bare.startsWith(n));
      return name ? [name, bare.slice(name.length)] : [term];
    })
    .filter(Boolean);
}

// 「us」が brush や Australia の途中に当たらないよう、3 文字までの英数字は単語の頭だけに当てる。
// 2 文字の国コードはその国だけを指す (us が USSR に、uk が Ukraine に当たるため)
function hit(e: Entry, term: string, key: PresetKey) {
  if (term.length === 2 && term in COUNTRY_LABEL) return PRESET_META[key].country === term;
  if (/^[a-z0-9]{1,3}$/.test(term)) return e.heads.some((h) => h.startsWith(term));
  return e.text.includes(term);
}

/**
 * 検索語に合う迷彩。語をすべて含むものを、一覧の順のまま返す。
 * 名前・国・年代・用途・系統で見つからないときだけ、由来の説明文まで広げる。
 */
export function searchPresets(q: string): PresetKey[] {
  const terms = termsOf(q);
  if (!terms.length) return PRESET_KEYS;
  const find = (cache: typeof byMeta, fields: typeof metaFields) =>
    PRESET_KEYS.filter((k) => {
      const e = lookup(cache, k, fields);
      return terms.every((term) => hit(e, term, k));
    });
  const direct = find(byMeta, metaFields);
  return direct.length ? direct : find(byStory, storyFields);
}
