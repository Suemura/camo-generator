// パレットライブラリ。規格名ベース、模型塗料品番は note のみ。出典は各エントリの source と docs/design/palette-library-sources.md。
import type { L10n, Lang } from "@/i18n/types";
import raw from "./palette-library.json";

export type Hue = "green" | "brown" | "tan" | "grey" | "blue" | "black" | "other";

export interface LibraryColor {
  id: string;
  name: string;
  std: string;
  code: string;
  hex: string;
  tags: { hue: Hue; use: string[]; country: string[] };
  note?: string;
  /** 日本語を含む name / std / code / note の英語版。日本語を含まないフィールドには付けない (tests/i18n-data.test.ts) */
  nameEn?: string;
  stdEn?: string;
  codeEn?: string;
  noteEn?: string;
  source?: string;
}

/** 表示用の name / std / code / note を言語で選ぶ。en 版が無いフィールドは元の値 (元が英語) */
export function libraryLabel(c: LibraryColor, lang: Lang) {
  const en = lang === "en";
  return {
    name: (en && c.nameEn) || c.name,
    std: (en && c.stdEn) || c.std,
    code: (en && c.codeEn) || c.code,
    note: en ? (c.noteEn ?? c.note) : c.note,
  };
}

export const LIBRARY: LibraryColor[] = raw as LibraryColor[];

export const HUE_LABEL: Record<Hue, L10n> = {
  green: { ja: "グリーン", en: "Green" },
  brown: { ja: "ブラウン", en: "Brown" },
  tan: { ja: "タン / サンド", en: "Tan / sand" },
  grey: { ja: "グレー", en: "Grey" },
  blue: { ja: "ブルー", en: "Blue" },
  black: { ja: "ブラック", en: "Black" },
  other: { ja: "その他", en: "Other" },
};

export { COUNTRY_LABEL } from "./countries";

export const USE_LABEL: Record<string, L10n> = {
  tank: { ja: "戦車 / 車両", en: "Tanks / vehicles" },
  aircraft: { ja: "航空機", en: "Aircraft" },
  ship: { ja: "艦船", en: "Ships" },
  uniform: { ja: "被服 / 装具", en: "Uniforms / gear" },
  "camo-m81": { ja: "M81 ウッドランド", en: "M81 Woodland" },
  "camo-erdl": { ja: "ERDL (米国)", en: "ERDL (US)" },
  "camo-vegetato": { ja: "ベジェタート (イタリア)", en: "Vegetato (Italy)" },
  "camo-wz93": { ja: "wz.93 パンテラ (ポーランド)", en: "wz. 93 Pantera (Poland)" },
  "camo-marpat": { ja: "MARPAT 系", en: "MARPAT family" },
  "camo-aor": { ja: "AOR 系", en: "AOR family" },
  "camo-ucp": { ja: "UCP", en: "UCP" },
  "camo-multicam": { ja: "MultiCam 系", en: "MultiCam family" },
  "camo-ocp": { ja: "OCP (スコーピオン W2)", en: "OCP (Scorpion W2)" },
  "camo-mtp": { ja: "MTP (英国)", en: "MTP (UK)" },
  "camo-flecktarn": { ja: "フレックターン", en: "Flecktarn" },
  "camo-wuestentarn": { ja: "ヴュステンターン (3 色デザート)", en: "Wüstentarn (3-color desert)" },
  "camo-tibetarn": { ja: "Tibetarn (中国 高原)", en: "Tibetarn (China, plateau)" },
  "camo-m84": { ja: "M/84 系 (デンマーク・ロシア)", en: "M/84 family (Denmark / Russia)" },
  "camo-dpm": { ja: "DPM", en: "DPM" },
  "camo-ddpm": { ja: "デザート DPM (DDPM)", en: "Desert DPM (DDPM)" },
  "camo-3color-desert": { ja: "3 色デザート", en: "3-color desert" },
  "camo-6color-desert": {
    ja: "6 色デザート (チョコチップ)",
    en: "6-color desert (chocolate chip)",
  },
  "camo-jgsdf2": { ja: "陸自迷彩 2 型", en: "JGSDF Type 2" },
  "camo-auscam": { ja: "オーストラリア DPCU", en: "Australian DPCU" },
  "camo-taz83": { ja: "TAZ 83 (スイス)", en: "TAZ 83 (Switzerland)" },
  "camo-cadpat": { ja: "CADPAT", en: "CADPAT" },
  "camo-pla07": { ja: "07 式", en: "Type 07" },
  "camo-pla07-ocean": { ja: "07 式 海洋", en: "Type 07 Ocean" },
  "camo-pla07-arid": { ja: "07 式 荒漠", en: "Type 07 Arid" },
  "camo-pla07-woodland": { ja: "07 式 林地", en: "Type 07 Woodland" },
  "camo-pla07-urban": { ja: "07 式 城市", en: "Type 07 Urban" },
  "camo-emr": { ja: "EMR", en: "EMR" },
  "camo-emr-desert": { ja: "EMR デザート", en: "EMR Desert" },
  "camo-frogskin": { ja: "フロッグスキン (M1942)", en: "Frog Skin (M1942)" },
  "camo-tigerstripe": { ja: "タイガーストライプ", en: "Tigerstripe" },
  "camo-berezka": { ja: "ベリョースカ (KLMK)", en: "Berezka (KLMK)" },
  "camo-rok_granite": { ja: "花崗岩デジタル (韓国)", en: "Granite B (South Korea)" },
  "camo-nwu1": { ja: "NWU Type I", en: "NWU Type I" },
  "camo-mm14": { ja: "MM-14 (ウクライナ)", en: "MM-14 (Ukraine)" },
  "camo-brushstroke": { ja: "ローデシアン・ブラッシュストローク", en: "Rhodesian Brushstroke" },
  "camo-lizard": { ja: "リザード (TAP47)", en: "Lizard (TAP47)" },
  "camo-splinter": { ja: "スプリンター (Splittertarn)", en: "Splinter (Splittertarn)" },
  "camo-m90": { ja: "M90 (スウェーデン)", en: "M90 (Sweden)" },
  "camo-strichtarn": { ja: "シュトリヒタルン (Strichtarn)", en: "Strichtarn" },
  "camo-desert_night": { ja: "デザートナイト (米国)", en: "Desert Night (US)" },
  "camo-m05": { ja: "M05 (フィンランド)", en: "M05 (Finland)" },
  "camo-abu": { ja: "ABU (米空軍)", en: "ABU (US Air Force)" },
  "camo-telo_mimetico": {
    ja: "テロ・ミメティコ (イタリア M1929)",
    en: "Telo mimetico (Italy M1929)",
  },
  "camo-erbsentarn57": {
    ja: "エルプセンタルン M57 (オーストリア)",
    en: "Erbsentarn M57 (Austria)",
  },
  "camo-m10rs": { ja: "M-MDU-10 (セルビア)", en: "M-MDU-10 (Serbia)" },
  "camo-m2008tr": { ja: "M2008 Nano (トルコ)", en: "M2008 Nano (Turkey)" },
  "camo-ttsmkk44": { ja: "TTsMKK (ソ連 1944)", en: "TTsMKK (USSR 1944)" },
  "camo-platanenmuster": {
    ja: "プラタナス迷彩 (ドイツ 1937)",
    en: "Plane tree pattern (Germany 1937)",
  },
  "camo-erbsenmuster44": {
    ja: "エルプセンムスター 44 (ドイツ 1944)",
    en: "Erbsenmuster 44 (Germany 1944)",
  },
  "camo-puma89": { ja: "wz.89 プーマ (ポーランド)", en: "wz. 89 Puma (Poland)" },
  "camo-moro68": { ja: "wz.68 Moro (ポーランド)", en: "wz. 68 Moro (Poland)" },
  "camo-soldier2000": { ja: "ソルジャー 2000 (南アフリカ)", en: "Soldier 2000 (South Africa)" },
  "camo-sumpfmuster43": {
    ja: "ズンプフムスター 43 (ドイツ)",
    en: "Sumpfmuster 43 (Germany)",
  },
  "camo-darah64": {
    ja: "ダラー・ムンガリル (インドネシア)",
    en: "Darah Mengalir (Indonesia)",
  },
  "camo-leibermuster45": {
    ja: "ライバームスター 45 (ドイツ)",
    en: "Leibermuster 45 (Germany)",
  },
  "camo-jgsdf1": { ja: "陸自迷彩 1 型", en: "JGSDF Type 1" },
  "camo-jigsaw56": { ja: "ジグソー m/56 (ベルギー)", en: "Jigsaw m/56 (Belgium)" },
  "camo-flachentarn58": { ja: "フレッヒェンタルン (東ドイツ)", en: "Flächentarn (East Germany)" },
  "camo-vsr93": { ja: "VSR-93 (ロシア)", en: "VSR-93 (Russia)" },
  "camo-flora98": { ja: "フローラ (ロシア)", en: "Flora (Russia)" },
  "camo-ttsko84": { ja: "TTsKO (ソ連 1984)", en: "TTsKO (USSR 1984)" },
  "camo-bme": { ja: "BME (フランス)", en: "BME (France)" },
  "camo-m2015hu": { ja: "2015M (ハンガリー)", en: "2015M (Hungary)" },
  "camo-mkk38": { ja: "MKK アメーバ (ソ連 1938)", en: "MKK “Amoeba” (USSR 1938)" },
  "camo-m89yu": { ja: "M89 オークリーフ (ユーゴスラビア)", en: "M89 Oak Leaf (Yugoslavia)" },
  "camo-mmdu02": { ja: "M-MDU-02 (セルビア)", en: "M-MDU-02 (Serbia)" },
  "camo-vz95": { ja: "vz.95 (チェコ)", en: "vz. 95 (Czech Republic)" },
  "camo-vz60": { ja: "vz.60 Mlok (チェコスロバキア)", en: "vz. 60 Mlok (Czechoslovakia)" },
  "camo-m59es": { ja: "M59 ロコソ (スペイン)", en: "M59 Rocoso (Spain)" },
  "camo-xingkong21": { ja: "21 式 星空迷彩 (中国)", en: "Type 21 Starry Sky (China)" },
  "camo-mitchell53": { ja: "ミッチェル (米海兵隊)", en: "Mitchell (USMC)" },
  "camo-wineleaf53": { ja: "ワインリーフ (米海兵隊)", en: "Wine Leaf (USMC)" },
  "camo-wavepat": { ja: "WAVEPAT (韓国海兵隊)", en: "WAVEPAT (ROK Marines)" },
  "camo-m64pt": { ja: "M1964 縦リザード (ポルトガル)", en: "M1964 Vertical Lizard (Portugal)" },
  "camo-taz90": { ja: "TAZ 90 (スイス)", en: "TAZ 90 (Switzerland)" },
  "camo-taz07": { ja: "TAZ 07 (スイス)", en: "TAZ 07 (Switzerland)" },
  "camo-mut16": { ja: "MUT 16 (スイス)", en: "MUT 16 (Switzerland)" },
  "camo-dpdu": { ja: "DPDU (オーストラリア)", en: "DPDU (Australia)" },
  "camo-cadpat_ar": { ja: "CADPAT AR", en: "CADPAT AR" },
  "camo-daguet": { ja: "ダゲ (フランス)", en: "Daguet (France)" },
  "camo-cce": { ja: "CCE (フランス)", en: "CCE (France)" },
  "camo-jasdf_digital": { ja: "空自デジタル迷彩", en: "JASDF Digital" },
  "camo-nfp": { ja: "NFP (オランダ)", en: "NFP (Netherlands)" },
  "camo-m98no": { ja: "M/98 (ノルウェー)", en: "M/98 (Norway)" },
  "camo-jmsdf_digital": { ja: "海自デジタル迷彩", en: "JMSDF Digital" },
  "camo-rmn_digital": { ja: "マレーシア海軍デジタル", en: "Malaysian Navy Digital" },
  "camo-pcg_blue": { ja: "フィリピン沿岸警備隊デジタル", en: "Philippine Coast Guard Digital" },
  "camo-dpnu": { ja: "DPNU (オーストラリア海軍)", en: "DPNU (Royal Australian Navy)" },
  "camo-pla99_navy": { ja: "99 式 海洋迷彩 (中国)", en: "Type 99 Navy (China)" },
  "camo-k17_navy": { ja: "K17 海軍型 (ベトナム)", en: "K17 Navy (Vietnam)" },
  "camo-k17_coast": { ja: "K17 沿岸警備隊型 (ベトナム)", en: "K17 Coast Guard (Vietnam)" },
  "camo-k07_coast": { ja: "K07 沿岸警備隊型 (ベトナム)", en: "K07 Coast Guard (Vietnam)" },
  "camo-pla_ripple": { ja: "ブルーリップル (中国)", en: "Blue Ripple (China)" },
  "camo-pla_oceanic90": { ja: "海洋ウッドランド (中国)", en: "Oceanic Woodland (China)" },
  "camo-doreng_layar": { ja: "ドレン・ラヤル (インドネシア)", en: "Doreng Layar (Indonesia)" },
  "camo-mmpu": { ja: "MMPU (オーストラリア海軍)", en: "MMPU (Royal Australian Navy)" },
  "camo-mm14_navy": { ja: "MM-14 海軍型 (ウクライナ)", en: "MM-14 Navy (Ukraine)" },
};

const uniq = (xs: string[]) => Array.from(new Set(xs));
export const ALL_COUNTRIES = uniq(LIBRARY.flatMap((c) => c.tags.country));
export const ALL_USES = uniq(LIBRARY.flatMap((c) => c.tags.use));

const BY_ID = new Map(LIBRARY.map((c) => [c.id, c]));
const BY_HEX = new Map<string, LibraryColor>();
for (const c of LIBRARY) if (!BY_HEX.has(c.hex.toLowerCase())) BY_HEX.set(c.hex.toLowerCase(), c);

export function libraryById(id: string | undefined): LibraryColor | undefined {
  return id ? BY_ID.get(id) : undefined;
}
/** hex から逆引き (同 hex が複数ある場合は最初の 1 件)。URL には hex しか無いので復元用 */
export function libraryByHex(hex: string): LibraryColor | undefined {
  return BY_HEX.get(hex.toLowerCase());
}
