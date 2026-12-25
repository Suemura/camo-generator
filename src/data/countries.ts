// 国コード → 表示名。カラーライブラリ (palette.ts) と迷彩プリセット (presets-meta.ts) で共用する。
// palette-library.json に依存しない小モジュールとして切り出してあるのは、presets-meta.ts 経由で
// 100 色以上の JSON が初期バンドルに載るのを避けるため。
import type { L10n } from "@/i18n/types";

export const COUNTRY_LABEL: Record<string, L10n> = {
  us: { ja: "米国", en: "USA" },
  ru: { ja: "ソ連 / ロシア", en: "USSR / Russia" },
  ca: { ja: "カナダ", en: "Canada" },
  cn: { ja: "中国", en: "China" },
  uk: { ja: "英国", en: "UK" },
  de: { ja: "ドイツ", en: "Germany" },
  jp: { ja: "日本", en: "Japan" },
  au: { ja: "オーストラリア", en: "Australia" },
  fr: { ja: "フランス", en: "France" },
  ch: { ja: "スイス", en: "Switzerland" },
  it: { ja: "イタリア", en: "Italy" },
  il: { ja: "イスラエル", en: "Israel" },
  vn: { ja: "ベトナム", en: "Vietnam" },
  dk: { ja: "デンマーク", en: "Denmark" },
  nl: { ja: "オランダ", en: "Netherlands" },
  fi: { ja: "フィンランド", en: "Finland" },
  pl: { ja: "ポーランド", en: "Poland" },
  ua: { ja: "ウクライナ", en: "Ukraine" },
  se: { ja: "スウェーデン", en: "Sweden" },
  za: { ja: "南アフリカ", en: "South Africa" },
  id: { ja: "インドネシア", en: "Indonesia" },
  be: { ja: "ベルギー", en: "Belgium" },
  es: { ja: "スペイン", en: "Spain" },
  kr: { ja: "韓国", en: "South Korea" },
  at: { ja: "オーストリア", en: "Austria" },
  tr: { ja: "トルコ", en: "Turkey" },
  rs: { ja: "セルビア", en: "Serbia" },
  no: { ja: "ノルウェー", en: "Norway" },
  hu: { ja: "ハンガリー", en: "Hungary" },
  cz: { ja: "チェコ", en: "Czech Republic" },
  pt: { ja: "ポルトガル", en: "Portugal" },
  // ISO 3166-1 から削除されたコード。迷彩を制定した当時の国名で示す (yu: 旧ユーゴスラビア、rh: 現ジンバブエ、dd: 東ドイツ、cs: 現チェコとスロバキア)
  yu: { ja: "ユーゴスラビア", en: "Yugoslavia" },
  rh: { ja: "ローデシア", en: "Rhodesia" },
  dd: { ja: "東ドイツ", en: "East Germany" },
  cs: { ja: "チェコスロバキア", en: "Czechoslovakia" },
  other: { ja: "その他", en: "Other" },
};
