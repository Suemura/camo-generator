// プリセットの表示メタ。生成パラメータは src/core/camo.js の PRESETS が正本。
// 名称は「〜風」表記 (MARPAT 等は商標。公式図案の複製ではない)。
// 実物リファレンス画像はアプリに同梱しない (refs/ に開発時専用で置く。refs/README.md)。
// 選択 UI (PresetPickerDrawer) は 4 軸のタグ (系統 group / 使用環境 env / 国 country / 年代 era) で絞り込む。

import type { PresetKey } from "@/core/camo.js";
import type { L10n } from "@/i18n/types";

/** 図案の系統 (生成手法・見た目の大分類)。表示順は PRESET_GROUPS */
export type PresetGroup = "woodland" | "desert" | "digital" | "stroke" | "geometric" | "other";

export const PRESET_GROUPS: { key: PresetGroup; label: L10n }[] = [
  { key: "woodland", label: { ja: "ウッドランド系", en: "Woodland" } },
  { key: "desert", label: { ja: "デザート系", en: "Desert" } },
  { key: "digital", label: { ja: "デジタル系", en: "Digital" } },
  { key: "stroke", label: { ja: "ストローク系", en: "Stroke" } },
  { key: "geometric", label: { ja: "幾何 / 直線系", en: "Geometric / linear" } },
  { key: "other", label: { ja: "その他", en: "Other" } },
];

/** 想定する使用環境。実物が配備された地域・地形から付ける (色味の印象ではなく運用実態) */
export type PresetEnv = "forest" | "jungle" | "arid" | "urban" | "marine" | "snow" | "transitional";

export const ENV_LABEL: Record<PresetEnv, L10n> = {
  forest: { ja: "森林 / 温帯林", en: "Forest / temperate woodland" },
  jungle: { ja: "ジャングル", en: "Jungle" },
  arid: { ja: "砂漠 / 乾燥地", en: "Desert / arid" },
  urban: { ja: "市街地", en: "Urban" },
  marine: { ja: "海上 / 沿岸", en: "Maritime / coastal" },
  snow: { ja: "雪上 / 寒冷地", en: "Snow / arctic" },
  transitional: { ja: "汎用 / 移行帯", en: "Universal / transitional" },
};
/** 入口の絞り込みに 1 行で並べる短い名前 */
export const ENV_SHORT: Record<PresetEnv, L10n> = {
  forest: { ja: "森林", en: "Forest" },
  jungle: { ja: "ジャングル", en: "Jungle" },
  arid: { ja: "砂漠", en: "Desert" },
  urban: { ja: "市街地", en: "Urban" },
  marine: { ja: "海", en: "Sea" },
  snow: { ja: "雪", en: "Snow" },
  transitional: { ja: "汎用", en: "Universal" },
};
export const ALL_ENVS = Object.keys(ENV_LABEL) as PresetEnv[];

/** 制式採用年代 (10 年刻み)。note 冒頭の年代表記と一致させる */
export type PresetEra =
  | "1920s"
  | "1930s"
  | "1940s"
  | "1950s"
  | "1960s"
  | "1980s"
  | "1990s"
  | "2000s"
  | "2010s"
  | "2020s";

export const ERA_LABEL: Record<PresetEra, L10n> = {
  "1920s": { ja: "1920 年代", en: "1920s" },
  "1930s": { ja: "1930 年代", en: "1930s" },
  "1940s": { ja: "1940 年代", en: "1940s" },
  "1950s": { ja: "1950 年代", en: "1950s" },
  "1960s": { ja: "1960 年代", en: "1960s" },
  "1980s": { ja: "1980 年代", en: "1980s" },
  "1990s": { ja: "1990 年代", en: "1990s" },
  "2000s": { ja: "2000 年代", en: "2000s" },
  "2010s": { ja: "2010 年代", en: "2010s" },
  "2020s": { ja: "2020 年代", en: "2020s" },
};
export const ALL_ERAS = Object.keys(ERA_LABEL) as PresetEra[];

export interface PresetMeta {
  /** UI 表示名 (ja は「〜風」、en は "-inspired") */
  label: L10n;
  /** 補足 (年代・色数・形状) */
  note: L10n;
  /** 由来国。COUNTRY_LABEL のキー */
  country: string;
  /** 選択 UI のグループ (系統軸) */
  group: PresetGroup;
  /** 使用環境 (1 件以上) */
  env: PresetEnv[];
  /** 制式採用年代 */
  era: PresetEra;
  /** SVG 出力可否 (セルグリッド系のみ) */
  svg: boolean;
}

export const PRESET_META: Record<PresetKey, PresetMeta> = {
  woodland: {
    label: { ja: "ウッドランド風 (M81)", en: "Woodland-inspired (M81)" },
    note: { ja: "1981〜 4 色。有機形状", en: "1981– 4 colors. Organic shapes" },
    country: "us",
    group: "woodland",
    env: ["forest"],
    era: "1980s",
    svg: false,
  },
  cce: {
    label: { ja: "CCE 風 (フランス)", en: "CCE-inspired (France)" },
    note: {
      ja: "1990〜 4 色。M81 派生の横長",
      en: "1990– 4 colors. Horizontally stretched M81 derivative",
    },
    country: "fr",
    group: "woodland",
    env: ["forest"],
    era: "1990s",
    svg: false,
  },
  erdl: {
    // 南ベトナムで配備された緑優勢版。M81 の原型
    label: { ja: "ERDL 風 (米国 lowland)", en: "ERDL-inspired (US, lowland)" },
    note: {
      ja: "1967〜 4 色。M81 の原型、緑優勢で細かい",
      en: "1967– 4 colors. M81 predecessor, green-dominant and finer",
    },
    country: "us",
    group: "woodland",
    env: ["jungle"],
    era: "1960s",
    svg: false,
  },
  erdl_highland: {
    // 緑優勢版に続いて配備された褐色優勢版。形状は erdl と同一で刷り色だけが違う
    label: { ja: "ERDL 風 (米国 highland)", en: "ERDL-inspired (US, highland)" },
    note: {
      ja: "1968〜 4 色。ERDL の褐色優勢版",
      en: "1968– 4 colors. Brown-dominant ERDL",
    },
    country: "us",
    group: "woodland",
    env: ["jungle"],
    era: "1960s",
    svg: false,
  },
  vegetato: {
    label: { ja: "ベジェタート風 (イタリア)", en: "Vegetato-inspired (Italy)" },
    note: {
      ja: "2004〜 4 色。苔状に波打つ縁と飛沫",
      en: "2004– 4 colors. Moss-like ragged edges and splashes",
    },
    country: "it",
    group: "woodland",
    env: ["forest"],
    era: "2000s",
    svg: false,
  },
  wz93: {
    label: { ja: "wz.93 パンテラ風 (ポーランド)", en: "wz. 93 Pantera-inspired (Poland)" },
    note: {
      ja: "1993〜 4 色。指状の輪郭、鉤形に折れる黒",
      en: "1993– 4 colors. Finger-like edges, hooked black shapes",
    },
    country: "pl",
    group: "woodland",
    env: ["forest"],
    era: "1990s",
    svg: false,
  },
  dcu: {
    label: { ja: "3 カラーデザート風 (DCU)", en: "3-Color Desert-inspired (DCU)" },
    note: { ja: "1990〜 3 色。有機形状", en: "1990– 3 colors. Organic shapes" },
    country: "us",
    group: "desert",
    env: ["arid"],
    era: "1990s",
    svg: false,
  },
  dbdu: {
    label: { ja: "6 カラーデザート風 (DBDU)", en: "6-Color Desert-inspired (DBDU)" },
    note: {
      ja: "1981〜 5 色。有機形状 + 小石斑点",
      en: "1981– 5 colors. Organic shapes + pebble spots",
    },
    country: "us",
    group: "desert",
    env: ["arid"],
    era: "1980s",
    svg: false,
  },
  auscam: {
    // DPCU は豪州本土の乾いた低木林を想定した汎用迷彩なので森林 + 移行帯
    label: { ja: "オーストラリア DPCU 風 (Auscam)", en: "Australian DPCU-inspired (Auscam)" },
    note: { ja: "1980 年代〜 5 色。丸い斑点", en: "1980s– 5 colors. Round spots" },
    country: "au",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1980s",
    svg: false,
  },
  taz83: {
    label: { ja: "TAZ 83 アルペンフラージュ風", en: "TAZ 83 Alpenflage-inspired" },
    note: {
      ja: "1983〜 6 色。鮮やかな赤、下向きの毛羽、白い小斑",
      en: "1983– 6 colors. Vivid red, downward fringes, small white spots",
    },
    country: "ch",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1980s",
    svg: false,
  },
  jgsdf2: {
    label: { ja: "陸自迷彩 2 型風", en: "JGSDF Type 2-inspired" },
    note: { ja: "1991〜 4 色。有機形状 + 斑点", en: "1991– 4 colors. Organic shapes + spots" },
    country: "jp",
    group: "woodland",
    env: ["forest"],
    era: "1990s",
    svg: false,
  },
  frogskin: {
    // リバーシブルの表面。太平洋戦線のジャングル用
    label: { ja: "フロッグスキン風 (ジャングル面)", en: "Frog Skin-inspired (jungle side)" },
    note: { ja: "1942〜 5 色。丸い斑点", en: "1942– 5 colors. Round spots" },
    country: "us",
    group: "woodland",
    env: ["jungle", "forest"],
    era: "1940s",
    svg: false,
  },
  frogskin_beach: {
    // 同じ生地の裏面。上陸戦の砂浜・珊瑚礁用
    label: { ja: "フロッグスキン風 (ビーチ面)", en: "Frog Skin-inspired (beach side)" },
    note: {
      ja: "1942〜 4 色。リバーシブルの裏面",
      en: "1942– 4 colors. Reverse side of the reversible fabric",
    },
    country: "us",
    group: "desert",
    env: ["arid"],
    era: "1940s",
    svg: false,
  },
  dpm: {
    label: { ja: "DPM 風 (英国)", en: "DPM-inspired (UK)" },
    note: {
      ja: "1960 年代〜 4 色。筆致状の有機形状",
      en: "1960s– 4 colors. Brushstroke-like organic shapes",
    },
    country: "uk",
    group: "woodland",
    env: ["forest"],
    era: "1960s",
    svg: false,
  },
  ddpm: {
    label: { ja: "デザート DPM 風 (DDPM)", en: "Desert DPM-inspired (DDPM)" },
    note: {
      ja: "1990 年代〜 2 色。サンド地にブラウン",
      en: "1990s– 2 colors. Brown on a sand ground",
    },
    country: "uk",
    group: "desert",
    env: ["arid"],
    era: "1990s",
    svg: false,
  },
  tigerstripe: {
    // 南ベトナム軍が起源で米軍特殊部隊が現地調達して広まった。country は現地製である南ベトナム側を採る
    label: { ja: "タイガーストライプ風", en: "Tigerstripe-inspired" },
    note: {
      ja: "1960 年代〜 4 色。横に流れる縞",
      en: "1960s– 4 colors. Horizontally flowing stripes",
    },
    country: "vn",
    group: "stroke",
    env: ["jungle"],
    era: "1960s",
    svg: false,
  },
  brushstroke: {
    // ローデシア軍が 1965〜1980 に使用。現ジンバブエ国軍にも引き継がれたが、
    // country は制定した国 (ローデシア) の歴史的コードを採る
    label: { ja: "ローデシアン・ブラッシュストローク風", en: "Rhodesian Brushstroke-inspired" },
    note: {
      ja: "1960 年代〜 4 色。太い斜めの筆跡",
      en: "1960s– 4 colors. Broad diagonal brushstrokes",
    },
    country: "rh",
    group: "stroke",
    env: ["jungle", "transitional"],
    era: "1960s",
    svg: false,
  },
  lizard: {
    // タイガーストライプの原型。TAP47 として 1950 年代から 1980 年代まで使われた
    label: { ja: "リザード (TAP47) 風", en: "Lizard-inspired (TAP47)" },
    note: {
      ja: "1950 年代〜 4 色。水平寄りの筆跡",
      en: "1950s– 4 colors. Near-horizontal brushstrokes",
    },
    country: "fr",
    group: "stroke",
    env: ["forest", "transitional"],
    era: "1950s",
    svg: false,
  },
  marpat: {
    // MARPAT の制式採用は 2002 年 (note の「4 色」は色数)
    label: { ja: "デジタル・ウッドランド風", en: "Digital Woodland-inspired" },
    note: { ja: "MARPAT 系 2002〜 4 色。ピクセル", en: "MARPAT family 2002– 4 colors. Pixels" },
    country: "us",
    group: "digital",
    env: ["forest"],
    era: "2000s",
    svg: true,
  },
  marpat_desert: {
    label: { ja: "デジタル・デザート風", en: "Digital Desert-inspired" },
    note: { ja: "MARPAT 系 2002〜 4 色。ピクセル", en: "MARPAT family 2002– 4 colors. Pixels" },
    country: "us",
    group: "digital",
    env: ["arid"],
    era: "2000s",
    svg: true,
  },
  aor1: {
    label: { ja: "AOR1 風 (デザート)", en: "AOR1-inspired (desert)" },
    note: { ja: "海軍 2010 年頃〜 4 色。微細ピクセル", en: "Navy c. 2010– 4 colors. Fine pixels" },
    country: "us",
    group: "digital",
    env: ["arid"],
    era: "2010s",
    svg: false,
  },
  aor2: {
    label: { ja: "AOR2 風 (ウッドランド)", en: "AOR2-inspired (woodland)" },
    note: { ja: "海軍 2010 年頃〜 4 色。微細ピクセル", en: "Navy c. 2010– 4 colors. Fine pixels" },
    country: "us",
    group: "digital",
    env: ["forest", "jungle"],
    era: "2010s",
    svg: false,
  },
  ucp: {
    // UCP は「都市・砂漠・森林のどこでも」を狙って灰緑に振った経緯があるので都市 + 汎用
    label: { ja: "UCP 風 (ACU)", en: "UCP-inspired (ACU)" },
    note: { ja: "陸軍 2004〜 3 色。ピクセル", en: "Army 2004– 3 colors. Pixels" },
    country: "us",
    group: "digital",
    env: ["urban", "transitional"],
    era: "2000s",
    svg: true,
  },
  cadpat: {
    label: { ja: "CADPAT 風 (温帯林)", en: "CADPAT-inspired (temperate woodland)" },
    note: { ja: "1997〜 4 色。緑 3 段のピクセル", en: "1997– 4 colors. Pixels in 3 greens" },
    country: "ca",
    group: "digital",
    env: ["forest"],
    era: "1990s",
    svg: true,
  },
  pla07: {
    label: { ja: "07 式 通用迷彩風", en: "Type 07 Universal-inspired (PLA)" },
    note: { ja: "2007〜 4 色。粗いピクセル", en: "2007– 4 colors. Coarse pixels" },
    country: "cn",
    group: "digital",
    env: ["forest", "transitional"],
    era: "2000s",
    svg: true,
  },
  pla07_ocean: {
    label: { ja: "07 式 海洋迷彩風 (海軍陸戦隊)", en: "Type 07 Ocean-inspired (PLA Marines)" },
    note: {
      ja: "2007〜 4 色。ブルー地の粗いピクセル",
      en: "2007– 4 colors. Coarse pixels on a blue ground",
    },
    country: "cn",
    group: "digital",
    env: ["marine"],
    era: "2000s",
    svg: true,
  },
  pla07_arid: {
    label: { ja: "07 式 荒漠迷彩風 (中国)", en: "Type 07 Arid-inspired (PLA)" },
    note: {
      ja: "2007〜 4 色。通用型の褐色系の配色替え",
      en: "2007– 4 colors. Brown recolor of the universal pattern",
    },
    country: "cn",
    group: "digital",
    env: ["arid"],
    era: "2000s",
    svg: true,
  },
  pla07_woodland: {
    label: { ja: "07 式 林地迷彩風 (中国)", en: "Type 07 Woodland-inspired (PLA)" },
    note: {
      ja: "2007〜 4 色。海洋型の緑系の配色替え",
      en: "2007– 4 colors. Green recolor of the ocean pattern",
    },
    country: "cn",
    group: "digital",
    env: ["forest"],
    era: "2000s",
    svg: true,
  },
  pla07_urban: {
    label: { ja: "07 式 城市迷彩風 (中国空軍)", en: "Type 07 Urban-inspired (PLA Air Force)" },
    note: {
      ja: "2010 年代 4 色。海洋型の青灰系の配色替え",
      en: "2010s 4 colors. Blue-grey recolor of the ocean pattern",
    },
    country: "cn",
    group: "digital",
    env: ["urban"],
    era: "2010s",
    svg: true,
  },
  emr: {
    label: { ja: "EMR 風 (デジタルフローラ)", en: "EMR-inspired (Digital Flora)" },
    note: {
      ja: "2008〜 4 色。縦長の微細ピクセル",
      en: "2008– 4 colors. Vertically elongated fine pixels",
    },
    country: "ru",
    group: "digital",
    env: ["forest"],
    era: "2000s",
    svg: true,
  },
  rok_granite: {
    label: { ja: "花崗岩デジタル風 (韓国)", en: "Granite B-inspired (South Korea)" },
    note: {
      ja: "2011〜 5 色。灰緑の地に大小の塊と 1 ピクセルの粒",
      en: "2011– 5 colors. Clusters and single-pixel grains on grey green",
    },
    country: "kr",
    group: "digital",
    env: ["forest", "transitional"],
    era: "2010s",
    svg: true,
  },
  emr_desert: {
    label: { ja: "EMR デザート風", en: "EMR Desert-inspired" },
    note: {
      ja: "2010 年代 3 色。EMR の砂漠向け配色替え",
      en: "2010s 3 colors. Desert recolor of EMR",
    },
    country: "ru",
    group: "digital",
    env: ["arid"],
    era: "2010s",
    svg: true,
  },
  splinter: {
    // スプリンター系の始祖。制定は 1931 年 (Splittermuster 31)、雨線は 1938 年以降の版
    label: { ja: "スプリンター風 (Splittertarn)", en: "Splinter-inspired (Splittertarn)" },
    note: {
      ja: "1931〜 3 色。直線多角形 + 雨線",
      en: "1931– 3 colors. Straight-edged polygons + rain strokes",
    },
    country: "de",
    group: "geometric",
    env: ["forest", "transitional"],
    era: "1930s",
    svg: false,
  },
  m90: {
    label: { ja: "M90 風 (スウェーデン)", en: "M90-inspired (Sweden)" },
    note: {
      ja: "1990〜 4 色。折れた帯と大きな緑の多角形",
      en: "1990– 4 colors. Bent angular bands between large green polygons",
    },
    country: "se",
    group: "geometric",
    env: ["forest"],
    era: "1990s",
    svg: false,
  },
  strichtarn: {
    // NVA (東ドイツ国家人民軍) の Strichtarn。2 色の縦ダッシュのみの図案。
    // ストロークで構成される図案なので group は stroke (ブラッシュストロークと同じ軸)
    label: { ja: "シュトリヒタルン風 (東ドイツ)", en: "Strichtarn-inspired (East Germany)" },
    note: {
      ja: "1965〜1990 2 色。細い縦ダッシュ (レインパターン)",
      en: "1965–1990 2 colors. Thin vertical dashes (rain pattern)",
    },
    country: "dd",
    group: "stroke",
    env: ["forest", "transitional"],
    era: "1960s",
    svg: false,
  },
  desert_night: {
    // 米陸軍 Desert Night Camouflage。正方形格子 + 欠落暗斑の 2 色図案。
    // 直線・格子で構成される図案なので group は geometric (スプリンターと同じ軸)
    label: { ja: "デザートナイト迷彩風 (米国)", en: "Desert Night Camouflage-inspired (US)" },
    note: {
      ja: "1980 年代 2 色。格子状の明色正方形と、格子が欠落する暗斑",
      en: "1980s 2 colors. Grid of light squares with blotches where the grid drops out",
    },
    country: "us",
    group: "geometric",
    env: ["arid"],
    era: "1980s",
    svg: true,
  },
  berezka: {
    // 色で溶け込むのではなく明色の塊で人型シルエットを破断させる設計。
    // デジタル系ではなく粗いステンシル版由来の階段なので group は other
    label: { ja: "ベリョースカ風 (KLMK)", en: "Berezka-inspired (KLMK)" },
    note: {
      ja: "1968〜 2 色。階段状の葉形シルエット",
      en: "1968– 2 colors. Stair-stepped leaf silhouettes",
    },
    country: "ru",
    group: "other",
    env: ["forest"],
    era: "1960s",
    svg: true,
  },
  nwu1: {
    label: { ja: "NWU Type I 風 (米海軍)", en: "NWU Type I-inspired (US Navy)" },
    note: {
      ja: "2008〜2019 4 色。青灰の粗いピクセル",
      en: "2008–2019 4 colors. Coarse blue-grey pixels",
    },
    country: "us",
    group: "digital",
    env: ["urban", "transitional"],
    era: "2000s",
    svg: true,
  },
  mm14: {
    label: { ja: "MM-14 風 (ウクライナ)", en: "MM-14-inspired (Ukraine)" },
    note: {
      ja: "2014〜 5 色。大きな塊と、対角に伸びる暗色の鎖",
      en: "2014– 5 colors. Large clusters with dark diagonal chains",
    },
    country: "ua",
    group: "digital",
    env: ["transitional", "arid"],
    era: "2010s",
    svg: true,
  },
  flecktarn: {
    label: { ja: "フレックターン風", en: "Flecktarn-inspired" },
    note: {
      ja: "1990〜 5 色。融合した丸い小斑と暗色の偏在",
      en: "1990– 5 colors. Merged round dots with clustered dark areas",
    },
    country: "de",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  wuestentarn: {
    // Wikipedia が「しばしば誤ってトロペンターンと呼ばれる」と注記する 3 色版。
    // 参照スウォッチの版数 (3) に従い 3-Farben-Tarndruck として扱う
    label: { ja: "ヴュステンターン風 (3 色デザート)", en: "Wüstentarn-inspired (3-color desert)" },
    note: {
      ja: "1993〜 3 色。タン地にグリーンの塊とブラウンの斑",
      en: "1993– 3 colors. Green blobs and brown spots on a tan ground",
    },
    country: "de",
    group: "desert",
    env: ["arid"],
    era: "1990s",
    svg: false,
  },
  // ---- フレックターン図案の配色替え (形状は flecktarn と共有) ----
  tibetarn: {
    label: { ja: "Tibetarn 風 (中国 高原)", en: "Tibetarn-inspired (China, plateau)" },
    note: {
      ja: "2000 年代〜 5 色。独図案の高原配色",
      en: "2000s– 5 colors. Plateau colorway of the German pattern",
    },
    country: "cn",
    group: "desert",
    env: ["arid", "transitional"],
    era: "2000s",
    svg: false,
  },
  arid_flecktarn: {
    // Mil-Tec の商用製品で軍の制式採用はない。country は製造元のドイツ
    label: { ja: "Arid フレックターン風 (商用)", en: "Arid Flecktarn-inspired (commercial)" },
    note: {
      ja: "2013〜 5 色。MultiCam 寄りの配色",
      en: "2013– 5 colors. MultiCam-leaning colorway",
    },
    country: "de",
    group: "desert",
    env: ["arid", "transitional"],
    era: "2010s",
    svg: false,
  },
  // ---- M/84 系 (独 5 版を 3 群に統合した配色替え) ----
  m84: {
    label: { ja: "M/84 風 (デンマーク)", en: "M/84-inspired (Denmark)" },
    note: {
      ja: "1984〜2018 3 色。独図案を 3 色に統合",
      en: "1984–2018 3 colors. German pattern merged into 3 colors",
    },
    country: "dk",
    group: "woodland",
    env: ["forest"],
    era: "1980s",
    svg: false,
  },
  m01dk: {
    label: { ja: "M/01 デザート風 (デンマーク)", en: "M/01 Desert-inspired (Denmark)" },
    note: { ja: "2001〜 3 色。M/84 の砂漠配色", en: "2001– 3 colors. Desert colorway of M/84" },
    country: "dk",
    group: "desert",
    env: ["arid"],
    era: "2000s",
    svg: false,
  },
  t99dk: {
    label: { ja: "T/99 デザート風 (デンマーク)", en: "T/99 Desert-inspired (Denmark)" },
    note: { ja: "1999 3 色。M/01 前段の試験型", en: "1999 3 colors. Trial pattern preceding M/01" },
    country: "dk",
    group: "desert",
    env: ["arid"],
    era: "1990s",
    svg: false,
  },
  flectar_d: {
    label: { ja: "Flectar-D 風 (ロシア)", en: "Flectar-D-inspired (Russia)" },
    note: {
      ja: "2006〜 3 色。M/84 の明色地配色",
      en: "2006– 3 colors. Light-ground colorway of M/84",
    },
    country: "ru",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "2000s",
    svg: false,
  },
  schneetarn: {
    // TacGear の商用スノー迷彩。仏 13e RDP が雪中で使用する。country は製造元のドイツ
    label: { ja: "Schneetarn 風 (スノー)", en: "Schneetarn-inspired (snow)" },
    note: { ja: "3 色。白地に黒とオリーブ", en: "3 colors. Black and olive on white" },
    country: "de",
    group: "other",
    env: ["snow"],
    era: "2000s",
    svg: false,
  },
  m84urban: {
    label: { ja: "M/84 アーバン風", en: "M/84 Urban-inspired" },
    note: {
      ja: "3 色。無彩色 3 段の市街地配色",
      en: "3 colors. Urban colorway in 3 neutral greys",
    },
    country: "dk",
    group: "other",
    env: ["urban"],
    era: "2000s",
    svg: false,
  },
  m05: {
    // フィンランド国防軍 M05 森林型。六方格子のドットで描かれた点描様式の斑点図案
    label: { ja: "M05 風 (フィンランド 森林型)", en: "M05-inspired (Finland, woodland)" },
    note: {
      ja: "2005〜 4 色。六方格子ドットの点描輪郭",
      en: "2005– 4 colors. Stippled outlines of hex-grid dots",
    },
    country: "fi",
    group: "woodland",
    env: ["forest"],
    era: "2000s",
    svg: false,
  },
  m05_snow: {
    // M05 雪型。白地にダークグレー 1 版。参照の実測で 2 色 (Issue 記載の 3 色ではない)
    label: { ja: "M05 風 (フィンランド 雪型)", en: "M05-inspired (Finland, snow)" },
    note: {
      ja: "2005〜 2 色。白地の冬季迷彩、森林型と同じ点描",
      en: "2005– 2 colors. White-ground winter camo with the same stippling",
    },
    country: "fi",
    group: "other",
    env: ["snow"],
    era: "2000s",
    svg: false,
  },
  multicam: {
    label: { ja: "マルチカム風 (MultiCam)", en: "MultiCam-inspired" },
    note: {
      ja: "2000 年代〜 7 色。無段階に移ろう地に、縦の茎と焦茶・クリームの斑。MultiCam は Crye Precision の商標",
      en: "2000s– 7 colors. Continuously shaded ground with vertical stems and dark brown / cream shapes. MultiCam is a trademark of Crye Precision",
    },
    country: "us",
    group: "other",
    env: ["transitional", "arid"],
    era: "2000s",
    svg: false,
  },
  ocp: {
    label: { ja: "OCP 風 (スコーピオン W2)", en: "OCP-inspired (Scorpion W2)" },
    note: {
      ja: "2015 年〜 7 色。緑の縦縞と茶の横縞が直交して移ろう地に、焦茶・クリームの斑。縦の茎は無い",
      en: "2015– 7 colors. Green shades in vertical bands and brown in horizontal bands under dark brown / cream shapes. No vertical stems",
    },
    country: "us",
    group: "other",
    env: ["transitional", "arid"],
    era: "2010s",
    svg: false,
  },
  mtp: {
    label: { ja: "MTP 風 (英国)", en: "MTP-inspired (UK)" },
    note: {
      ja: "2010 年〜 6 色。カーキと緑が溶け合う地に、DPM 譲りの斜めの筆跡と掠れた縁",
      en: "2010– 6 colors. Khaki melting into green under slanted, dry-edged brushstrokes inherited from DPM",
    },
    country: "uk",
    group: "other",
    env: ["transitional", "forest", "arid"],
    era: "2010s",
    svg: false,
  },
  telo_mimetico: {
    label: { ja: "テロ・ミメティコ風 (イタリア)", en: "Telo mimetico-inspired (Italy)" },
    note: {
      ja: "1929 年〜 3 色。滑らかな大きい塊が右上がりに流れ、先の丸い腕が伸びる。テント布が起源",
      en: "1929– 3 colors. Large smooth shapes slant up to the right with round-tipped arms. First issued as tent cloth",
    },
    country: "it",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1920s",
    svg: false,
  },
  jasdf_digital: {
    // 年は二次資料 (Camopedia) による。基地の格納庫や滑走路を想定した柄とされるので urban
    label: { ja: "空自デジタル迷彩風 (日本)", en: "JASDF Digital-inspired (Japan)" },
    note: {
      ja: "2009 年頃〜 5 色。明るい灰の地に青灰と灰の塊が密に並び、赤茶と黒褐色が少しだけ散る",
      en: "c. 2009– 5 colors. Dense blue-grey and grey clusters on light grey, with a few red-brown and brown-black patches",
    },
    country: "jp",
    group: "digital",
    env: ["urban"],
    era: "2000s",
    svg: true,
  },
  erbsentarn57: {
    label: {
      ja: "エルプセンタルン M57 風 (オーストリア)",
      en: "Erbsentarn M57-inspired (Austria)",
    },
    note: {
      ja: "1957 年〜 7 色（うち 2 色は重なり）。ピンクがかった灰の地に、滑らかな楕円の斑が重なり合う",
      en: "1957– 7 colors, two of them overlaps. Smooth oval spots overlapping on a pinkish-grey ground",
    },
    country: "at",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1950s",
    svg: false,
  },
  m10rs: {
    label: { ja: "M-MDU-10 風 (セルビア)", en: "M-MDU-10-inspired (Serbia)" },
    note: {
      ja: "2010〜 5 色。大きな塊の縁だけが四角いピクセルに崩れ、内側に明るい点が抜ける",
      en: "2010– 5 colors. Large solid shapes whose edges crumble into square pixels, with light specks inside",
    },
    country: "rs",
    group: "digital",
    env: ["forest", "transitional"],
    era: "2010s",
    svg: true,
  },
  ttsmkk44: {
    label: { ja: "TTsMKK 風 (ソ連 1944)", en: "TTsMKK-inspired (USSR 1944)" },
    note: {
      ja: "1944 年〜 3 色。階段状の輪郭の塊が斜めに流れ、黄褐色の細い枝が残る",
      en: "1944– 3 colors. Stair-stepped shapes flow diagonally, leaving thin yellow-tan slivers",
    },
    country: "ru",
    // ベリョースカと同じく粗い版由来の階段で、デジタル迷彩ではない
    group: "other",
    env: ["forest"],
    era: "1940s",
    svg: true,
  },
  platanenmuster: {
    label: {
      ja: "プラタナス迷彩風 夏面 (ドイツ)",
      en: "Plane tree pattern-inspired, summer side (Germany)",
    },
    note: {
      ja: "1937 年〜 4 色。赤みのある地に茶で縁取った緑の塊、その上に暗い紫褐色の楕円斑が散る",
      en: "1937– 4 colors. Green shapes edged in brown on a reddish ground, scattered with dark purplish ovals",
    },
    country: "de",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1930s",
    svg: false,
  },
  erbsenmuster44: {
    label: { ja: "エルプセンムスター 44 風 (ドイツ)", en: "Erbsenmuster 44-inspired (Germany)" },
    note: {
      ja: "1944 年。小さな丸斑が全面に並び、下の塊に応じて斑の色が切り替わる。通称ピードット",
      en: "1944. Small round dots cover everything and change color with the patch beneath. Nicknamed pea dot",
    },
    country: "de",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1940s",
    svg: false,
  },
  puma89: {
    label: { ja: "wz.89 プーマ風 (ポーランド)", en: "wz. 89 Puma-inspired (Poland)" },
    note: {
      ja: "1989〜1993 年頃 2 色。明るい網目が鱗を区切る爬虫類柄。大きい鱗と細かい鱗の帯が入れ替わる",
      en: "1989–c. 1993 2 colors. Reptile skin with a light mesh around dark scales, shifting between large and small",
    },
    country: "pl",
    group: "other",
    env: ["forest"],
    era: "1980s",
    svg: false,
  },
  moro68: {
    label: { ja: "wz.68 Moro 風 (ポーランド)", en: "wz. 68 Moro-inspired (Poland)" },
    note: {
      ja: "1968 年〜 2 色。灰緑の地を虫食い状の短い縦線が埋める。遠目には無地に近い。スケールを一定以上に上げても細かさは変わらない",
      en: "1968– 2 colors. Short, worm-like vertical lines fill a grey-green ground. Close to a solid color from afar. Beyond a certain scale the lines get no finer",
    },
    country: "pl",
    group: "stroke",
    env: ["forest", "transitional"],
    era: "1960s",
    svg: false,
  },
  abu: {
    label: { ja: "ABU 風 (デジタルタイガーストライプ)", en: "ABU-inspired (Digital Tiger Stripe)" },
    note: {
      ja: "空軍 2007〜 4 色。タイガーストライプをピクセルの階段で描く",
      en: "Air Force 2007– 4 colors. Tigerstripe redrawn in pixel steps",
    },
    country: "us",
    group: "digital",
    env: ["urban", "transitional"],
    era: "2000s",
    svg: true,
  },
  soldier2000: {
    label: { ja: "ソルジャー 2000 風 (南アフリカ)", en: "Soldier 2000-inspired (South Africa)" },
    note: {
      ja: "1994 年〜 5 色。茶の地に緑と灰の塊が群れ、淡い塊の中に暗い小斑が入る。縁の一部は指のように裂ける",
      en: "1994– 5 colors. Clustered green and grey shapes on brown, with dark flecks inside the pale ones and some edges split into fingers",
    },
    country: "za",
    group: "woodland",
    env: ["arid", "transitional"],
    era: "1990s",
    svg: false,
  },
  sumpfmuster43: {
    label: { ja: "ズンプフムスター 43 風 (ドイツ)", en: "Sumpfmuster 43-inspired (Germany)" },
    note: {
      ja: "1943 年〜 4 色。緑が主体の直線多角形。縁の片側だけが網点でぼけ、細い縦線が重なる",
      en: "1943– 4 colors. Mostly green, with straight-edged polygons stippled along one side of each edge, under thin vertical strokes",
    },
    country: "de",
    group: "geometric",
    env: ["forest", "transitional"],
    era: "1940s",
    svg: false,
  },
  darah64: {
    label: {
      ja: "ロレン・ダラー・ムンガリル風 (インドネシア)",
      en: "Loreng Darah Mengalir-inspired (Indonesia)",
    },
    note: {
      ja: "1964 年〜 4 色。太い焦げ茶の縦縞が蛇行しながら枝分かれし、縦長の穴が開く。配色は現行版",
      en: "1964– 4 colors. Broad dark brown vertical stripes meander and branch, with elongated gaps. Colors follow the current version",
    },
    country: "id",
    group: "stroke",
    env: ["jungle", "forest"],
    era: "1960s",
    svg: false,
  },
  m98no: {
    label: { ja: "M/98 風 (ノルウェー)", en: "M/98-inspired (Norway)" },
    note: {
      ja: "1998 年頃〜 3 色。暗い緑の地に、丸い腕を伸ばした緑とタンの大きな塊。小さな斑は無い",
      en: "c. 1998– 3 colors. Large green and tan shapes with rounded arms on dark green, with no small spots",
    },
    country: "no",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  leibermuster45: {
    label: { ja: "ライバームスター 45 風 (ドイツ)", en: "Leibermuster 45-inspired (Germany)" },
    note: {
      ja: "1945 年 8 色。滴の垂れる黒い弧の下に、上下の縁がほつれた緑と赤褐色。白く光る粒が群れる",
      en: "1945 8 colors. Dripping black arches over green and red-brown patches with frayed upper and lower edges, plus clusters of highlighted pebbles",
    },
    country: "de",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1940s",
    svg: false,
  },
  jgsdf1: {
    label: { ja: "陸自迷彩 1 型風 (熊笹迷彩)", en: "JGSDF Type 1-inspired" },
    // 採用年は資料で食い違うので書かない。era は、基準にした後期の布が広く使われた年代
    note: {
      ja: "4 色。笹の葉や牙のように尖った塊が横へ流れて枝分かれする。後期の布が基準",
      en: "4 colors. Pointed, fang-like shapes branch and run sideways. Based on the later print",
    },
    country: "jp",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1980s",
    svg: false,
  },
  jigsaw56: {
    label: { ja: "ジグソー m/56 風 (ベルギー)", en: "Jigsaw-inspired (Belgium m/56)" },
    note: {
      ja: "1956 年〜 5 色。緑・赤褐色・カーキの大きな塊がパズルのように噛み合い、境目に黒と白の縁が入る",
      en: "1956– 5 colors. Large green, red-brown, and khaki shapes interlock like puzzle pieces, with black and white edging along the borders",
    },
    country: "be",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1950s",
    svg: false,
  },
  flachentarn58: {
    label: { ja: "フレッヒェンタルン風 (東ドイツ)", en: "Flächentarn-inspired (East Germany)" },
    note: {
      ja: "1950 年代後半〜 4 色。灰みの地に茶・淡緑・青緑の塊が並び、縁が花びらのように細かくちぎれる",
      en: "Late 1950s– 4 colors. Brown, pale green, and blue-green patches on a greyish ground, with finely crumbled, petal-like edges",
    },
    country: "dd",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1950s",
    svg: false,
  },
  vsr93: {
    label: { ja: "VSR-93 風 (ロシア)", en: "VSR-93-inspired (Russia)" },
    note: {
      ja: "1990 年代 3 色。タンの地に、縦へ流れる緑と茶の塊。緑の面には先の細いタンの島が並ぶ",
      en: "1990s 3 colors. Green and brown shapes flow vertically over tan, with slender tan islands inside the green",
    },
    country: "ru",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  nfp_green: {
    label: { ja: "NFP グリーン風 (オランダ)", en: "NFP Green-inspired (Netherlands)" },
    note: {
      ja: "2010 年代〜 8 色。四角い画素を使わず、丸みのある小斑の集まりだけで大小の塊を作る",
      en: "2010s– 8 colors. Small rounded specks, never square pixels, gather into shapes of every size",
    },
    country: "nl",
    group: "woodland",
    env: ["forest", "urban"],
    era: "2010s",
    svg: false,
  },
  nfp_navy: {
    label: { ja: "NFP ネイビー風 (オランダ海軍)", en: "NFP Navy-inspired (Dutch Navy)" },
    note: {
      ja: "2020 年代〜 8 色。NFP グリーンと同じ図案の艦上用配色。青の濃淡にグレーベージュの小斑が散る",
      en: "2020s– 8 colors. NFP Green recolored for shipboard use, with grey-beige specks over shades of blue",
    },
    country: "nl",
    group: "other",
    env: ["marine"],
    era: "2020s",
    svg: false,
  },
  flora98: {
    label: { ja: "フローラ風 (ロシア 1998)", en: "Flora-inspired (Russia, 1998)" },
    note: {
      ja: "1998〜 3 色。黄緑の地に、暗緑と赤褐色の塊が横へ流れる。スイカの皮にたとえられる",
      en: "1998– 3 colors. Dark green and red-brown patches flow horizontally across a yellow-green ground, likened to watermelon rind",
    },
    country: "ru",
    group: "woodland",
    env: ["forest"],
    era: "1990s",
    svg: false,
  },
  ttsko84: {
    label: { ja: "TTsKO 風 (ソ連 1984)", en: "TTsKO-inspired (USSR 1984)" },
    note: {
      ja: "1984 年〜 3 色。明るいカーキとオリーブグリーンの滑らかな塊の上を、枝分かれする赤褐色の帯が貫く",
      en: "1984– 3 colors. Branching red-brown bands run across smooth patches of light khaki and olive green",
    },
    country: "ru",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1980s",
    svg: false,
  },
  bme: {
    label: { ja: "BME 風 (フランス)", en: "BME-inspired (France)" },
    note: {
      ja: "2020 年代。濃淡のあるベージュの地に、横へ流れる青緑・茶・白の塊と細い枝。小さな三角片が混じる",
      en: "2020s. Blue-green, brown and white shapes and thin branches flow sideways over shaded beige, with small triangles",
    },
    country: "fr",
    group: "other",
    env: ["transitional", "forest", "arid", "urban"],
    era: "2020s",
    svg: false,
  },
  m2015hu: {
    label: { ja: "2015M 風 (ハンガリー)", en: "2015M-inspired (Hungary)" },
    note: {
      ja: "2010 年代 7 色。タンとオリーブの面に、緑と銅茶の角張った塊、途切れた焦げ茶の枝、クリームの小片が重なる",
      en: "2010s 7 colors. Angular green and copper shapes, broken dark brown branches and small cream chips over tan and olive",
    },
    country: "hu",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "2010s",
    svg: false,
  },
  mkk38: {
    label: { ja: "MKK アメーバ風 (ソ連 1938)", en: "MKK “Amoeba”-inspired (USSR 1938)" },
    note: {
      ja: "1938 年〜 2 色。カーキの無地に、先の丸い突起を四方へ伸ばした赤褐色の大きな塊が離れて並ぶ",
      en: "1938– 2 colors. Large red-brown blobs with round-tipped lobes sit apart on plain khaki",
    },
    country: "ru",
    group: "other",
    env: ["forest", "transitional"],
    era: "1930s",
    svg: false,
  },
  m89yu: {
    label: { ja: "M89 オークリーフ風 (ユーゴスラビア)", en: "M89 Oak Leaf-inspired (Yugoslavia)" },
    note: {
      ja: "1990 年〜 5 色。浅い切れ込みの並ぶ大きな塊が、どの色も同じくらいの面積で噛み合う",
      en: "1990– 5 colors. Large, shallowly notched shapes interlock, each color covering a similar area",
    },
    country: "yu",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  mmdu02: {
    label: { ja: "M-MDU-02 風 (セルビア)", en: "M-MDU-02-inspired (Serbia)" },
    note: {
      ja: "2000 年代初め〜 5 色。M89 オークリーフと同じ形の色替えで、タンと茶と黒が目立つ",
      en: "Early 2000s– 5 colors. The M89 oak leaf shapes recolored, with prominent tan, brown and black",
    },
    country: "rs",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "2000s",
    svg: false,
  },
  vz95: {
    label: { ja: "vz.95 風 (チェコ)", en: "vz. 95-inspired (Czech Republic)" },
    note: {
      ja: "1995 年〜 4 色。縦に噛み合うオリーブと茶の面に、枝分かれする明緑と黒が載る",
      en: "1995– 4 colors. Branching light green and black shapes over vertically interlocking olive and brown areas",
    },
    country: "cz",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  vz60: {
    label: { ja: "vz.60 Mlok 風 (チェコスロバキア)", en: "vz. 60 Mlok-inspired (Czechoslovakia)" },
    note: {
      ja: "1960 年〜 5 色。黒い面の上に、緑の大きな塊と 2 色の黄の帯が並び、砂色の帯の中にはタンの島が載る",
      en: "1960– 5 colors. Large green patches and bands of two yellows over black, with tan islands inside the sand-yellow bands",
    },
    country: "cs",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1960s",
    svg: false,
  },
  m59es: {
    label: { ja: "M59 ロコソ風 (スペイン)", en: "Rocoso-inspired (Spain M59)" },
    note: {
      ja: "1959 年頃〜 9 色。タンの地に緑・赤褐色・黒が重なり、地を抜いた白い短線の上では色が明るく透ける",
      en: "c. 1959– 9 colors. Green, red-brown and black overlap on tan, turning brighter where they cross short white dashes left out of the ground",
    },
    country: "es",
    group: "woodland",
    env: ["transitional"],
    era: "1950s",
    svg: false,
  },
  xingkong21: {
    label: { ja: "21 式 星空迷彩風 (中国)", en: "Type 21 Starry Sky-inspired (PLA)" },
    note: {
      ja: "2021 年〜 5 色 (叢林)。輪郭の締まった大きな塊を、濃さの変わるベージュの細かい飛沫が溶かす",
      en: "2021– 5 colors (jungle). Fine beige spatter of varying density dissolves large, clean-edged patches",
    },
    country: "cn",
    group: "digital",
    env: ["jungle", "forest"],
    era: "2020s",
    svg: true,
  },
  mitchell53: {
    label: {
      ja: "ミッチェル風 (米海兵隊 1953 クラウド面)",
      en: "Mitchell-inspired (USMC 1953, clouds side)",
    },
    note: {
      ja: "1953 年〜 6 色。円弧の連なる雲形が、焦茶・タン・赤茶・オーカー・薄茶で重なり合い、隙間に淡緑の地がのぞく",
      en: "1953– 6 colors. Scalloped cloud shapes in dark brown, tan, red-brown, ochre and light brown overlap, with a pale green ground showing between them",
    },
    country: "us",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1950s",
    svg: false,
  },
  m2008tr: {
    label: { ja: "M2008 Nano 風 (トルコ)", en: "M2008 Nano-inspired (Turkey)" },
    note: {
      ja: "2008〜 3 色。カーキと赤褐色の塊が緑の中を横に流れ、縁だけが細かい粒に崩れる",
      en: "2008– 3 colors. Khaki and red-brown shapes flow sideways through green, crumbling into fine bits only at the edges",
    },
    country: "tr",
    group: "digital",
    env: ["arid", "transitional"],
    era: "2000s",
    svg: true,
  },
  wavepat: {
    label: { ja: "WAVEPAT 風 (韓国海兵隊)", en: "WAVEPAT-inspired (ROK Marines)" },
    note: {
      ja: "2010〜 4 色。黒・オリーブグリーン・サンド・ライトタンのピクセルが、向きを変えながら波のように斜めに流れる",
      en: "2010– 4 colors. Black, olive green, sand and light tan pixels run diagonally in waves that slowly change direction",
    },
    country: "kr",
    group: "digital",
    env: ["marine", "forest", "transitional"],
    era: "2010s",
    svg: true,
  },
  m64pt: {
    label: {
      ja: "M1964 縦リザード風 (ポルトガル)",
      en: "M1964 Vertical Lizard-inspired (Portugal)",
    },
    note: {
      ja: "1960 年代〜 4 色。砂色の地に、赤褐色と緑の刷毛跡が縦に走る。重なった所は暗い茶",
      en: "1960s– 4 colors. Red-brown and green brush marks run down a sand ground and turn dark brown where they overlap",
    },
    country: "pt",
    group: "stroke",
    env: ["jungle", "transitional"],
    era: "1960s",
    svg: false,
  },
  taz90: {
    label: { ja: "TAZ 90 風 (スイス)", en: "TAZ 90-inspired (Switzerland)" },
    note: {
      ja: "1993〜 4 色。塊の上下の縁が縦の鋸歯になり、先の丸い緑の腕が重なる",
      en: "1993– 4 colors. Patches with upright saw-tooth edges under round-tipped green arms",
    },
    country: "ch",
    group: "woodland",
    env: ["forest", "transitional"],
    era: "1990s",
    svg: false,
  },
  taz07: {
    label: { ja: "TAZ 07 風 (スイス)", en: "TAZ 07-inspired (Switzerland)" },
    note: {
      ja: "2000 年代〜 4 色。TAZ 90 と同じ図案の乾燥地用配色。赤茶とモーブに淡い緑",
      en: "2000s– 4 colors. TAZ 90 recolored for arid regions in red-brown, mauve and pale green",
    },
    country: "ch",
    group: "desert",
    env: ["arid"],
    era: "2000s",
    svg: false,
  },
  mut16: {
    label: { ja: "MUT 16 風 (スイス)", en: "MUT 16-inspired (Switzerland)" },
    note: {
      ja: "2020 年代〜 4 色。TAZ 90 と同じ図案から黒をなくし、茶とベージュに寄せた配色",
      en: "2020s– 4 colors. TAZ 90 recolored in browns and beige, without black",
    },
    country: "ch",
    group: "woodland",
    env: ["transitional", "forest", "urban"],
    era: "2020s",
    svg: false,
  },
  dpdu: {
    label: { ja: "DPDU 風 (オーストラリア)", en: "DPDU-inspired (Australia)" },
    note: {
      ja: "2003〜 5 色。DPCU と同じ丸い斑点を、黄みの砂色・灰・藤色・赤茶に替えた砂漠用",
      en: "2003– 5 colors. DPCU spots recolored for desert in yellowish sand, greys, mauve and red brown",
    },
    country: "au",
    group: "desert",
    env: ["arid"],
    era: "2000s",
    svg: false,
  },
  cadpat_ar: {
    label: { ja: "CADPAT 風 (乾燥地)", en: "CADPAT-inspired (arid regions)" },
    note: {
      ja: "2002〜 3 色。広い 2 色の面に、暗い小片が散るピクセル",
      en: "2002– 3 colors. Pixelated broad areas in 2 colors with scattered dark patches",
    },
    country: "ca",
    group: "digital",
    env: ["arid"],
    era: "2000s",
    svg: true,
  },
  daguet: {
    label: { ja: "ダゲ風 (フランス)", en: "Daguet-inspired (France)" },
    note: {
      ja: "1989〜 3 色。明るい地に、太い横縞",
      en: "1989– 3 colors. Broad horizontal bands on a light ground",
    },
    country: "fr",
    group: "desert",
    env: ["arid"],
    era: "1980s",
    svg: false,
  },
  wineleaf53: {
    label: {
      ja: "ワインリーフ風 (米海兵隊 1953 リーフ面)",
      en: "Wine Leaf-inspired (USMC 1953, leaf side)",
    },
    note: {
      ja: "1953 年〜 6 色。淡緑の地に、葉脈を 1 本通した切れ込みのある葉を緑 2 色と茶で重ね、小さなオレンジの葉と赤茶の小枝を散らす",
      en: "1953– 6 colors. Lobed leaves with a single midrib, in two greens and brown, overlap on a pale green ground, with small orange leaves and red-brown twigs scattered among them",
    },
    country: "us",
    group: "woodland",
    env: ["forest"],
    era: "1950s",
    svg: false,
  },
  jmsdf_digital: {
    // 導入年は二次資料で 2010〜2013 年に割れるため、年代だけを書く
    label: { ja: "海自デジタル迷彩風 (日本)", en: "JMSDF Digital-inspired (Japan)" },
    note: {
      ja: "2010 年代〜 4 色。暗い青紫の地に、横長の青灰と淡い青の細かいピクセル",
      en: "2010s– 4 colors. Fine sideways blue-grey and pale blue pixels on dark violet-blue",
    },
    country: "jp",
    group: "digital",
    env: ["marine"],
    era: "2010s",
    svg: true,
  },
  rmn_digital: {
    label: { ja: "マレーシア海軍デジタル迷彩風", en: "Royal Malaysian Navy Digital-inspired" },
    note: {
      ja: "2016〜 4 色。灰茶とオフホワイトの地に青が散る",
      en: "2016– 4 colors. Blue scattered over grey-brown and off-white",
    },
    country: "my",
    group: "digital",
    env: ["marine"],
    era: "2010s",
    svg: true,
  },
  pcg_blue: {
    label: {
      ja: "フィリピン沿岸警備隊デジタル迷彩風",
      en: "Philippine Coast Guard Digital-inspired",
    },
    note: {
      ja: "2018〜 4 色。灰緑と紺の地に、黒と明るい灰の横長の塊",
      en: "2018– 4 colors. Sideways black and light grey clusters over grey-green and navy",
    },
    country: "ph",
    group: "digital",
    env: ["marine"],
    era: "2010s",
    svg: true,
  },
  dpnu: {
    label: { ja: "DPNU 風 (オーストラリア海軍)", en: "DPNU-inspired (Royal Australian Navy)" },
    note: {
      ja: "2008〜2020 年代初め 5 色。DPCU の丸い斑点を灰色系に",
      en: "2008–early 2020s 5 colors. DPCU’s round spots in greys",
    },
    country: "au",
    group: "woodland",
    env: ["marine"],
    era: "2000s",
    svg: false,
  },
  pla99_navy: {
    label: { ja: "99 式 海洋迷彩風 (中国海軍)", en: "Type 99 Navy-inspired (PLA Navy)" },
    note: {
      ja: "1999 年頃〜2007 4 色。ウッドランドの青版",
      en: "c. 1999–2007 4 colors. Woodland in blue",
    },
    country: "cn",
    group: "woodland",
    env: ["marine"],
    era: "1990s",
    svg: false,
  },
  k17_navy: {
    label: { ja: "K17 海軍型風 (ベトナム)", en: "K17 Navy-inspired (Vietnam)" },
    note: {
      ja: "2017〜 4 色。縦に流れる橙褐色と紺の塊に、淡い水色の島",
      en: "2017– 4 colors. Upright orange-brown and navy shapes with pale blue islands",
    },
    country: "vn",
    group: "woodland",
    env: ["marine"],
    era: "2010s",
    svg: false,
  },
  k17_coast: {
    label: { ja: "K17 沿岸警備隊型風 (ベトナム)", en: "K17 Coast Guard-inspired (Vietnam)" },
    note: {
      ja: "2017〜 4 色。海軍型と同じ縦の塊を、青と青灰で",
      en: "2017– 4 colors. The Navy version’s upright shapes in blue and blue-grey",
    },
    country: "vn",
    group: "woodland",
    env: ["marine"],
    era: "2010s",
    svg: false,
  },
  k07_coast: {
    // 採用年は不明。資料は 2007 年採用の元の K07 より後とだけ書くので、元の K07 と同じ年代に置く
    label: { ja: "K07 沿岸警備隊型風 (ベトナム)", en: "K07 Coast Guard-inspired (Vietnam)" },
    note: {
      ja: "2007 年以降 4 色。鮮やかな青と水色の、横長のウッドランド",
      en: "After 2007 4 colors. Wide woodland shapes in vivid blue and light blue",
    },
    country: "vn",
    group: "woodland",
    env: ["marine"],
    era: "2000s",
    svg: false,
  },
  pla_ripple: {
    label: { ja: "ブルーリップル風 (中国海軍)", en: "Blue Ripple-inspired (PLA Navy)" },
    note: {
      ja: "1990 年代初め 3 色。淡い灰に、さざ波のような青灰と暗緑の筆跡",
      en: "Early 1990s 3 colors. Blue-grey ripples and dark green strokes on pale grey",
    },
    country: "cn",
    group: "stroke",
    env: ["marine"],
    era: "1990s",
    svg: false,
  },
  pla_oceanic90: {
    label: {
      ja: "海洋ウッドランド風 (中国海軍陸戦隊)",
      en: "Oceanic Woodland-inspired (PLA Marines)",
    },
    note: {
      ja: "1990 年代半ば〜1999 年頃 4 色。丸い輪郭の大きなオリーブと青の塊",
      en: "Mid-1990s–c. 1999 4 colors. Large, smooth olive and blue shapes",
    },
    country: "cn",
    group: "woodland",
    env: ["marine"],
    era: "1990s",
    svg: false,
  },
  doreng_layar: {
    label: {
      ja: "ドレン・ラヤル風 (インドネシア海軍)",
      en: "Doreng Layar-inspired (Indonesian Navy)",
    },
    note: {
      ja: "2011〜 4 色。暗い灰と濃紺の水平な帯に、灰白の帯が散る",
      en: "2011– 4 colors. Level bands of dark grey and navy with scattered off-white ones",
    },
    country: "id",
    group: "digital",
    env: ["marine"],
    era: "2010s",
    svg: true,
  },
  mmpu: {
    label: { ja: "MMPU 風 (オーストラリア海軍)", en: "MMPU-inspired (Royal Australian Navy)" },
    note: {
      ja: "2021〜 6 色。濃淡のある灰の地に、暗い灰とオリーブの小斑",
      en: "2021– 6 colors. Small dark grey and olive spots on shaded grey",
    },
    country: "au",
    group: "other",
    env: ["marine"],
    era: "2020s",
    svg: false,
  },
  mm14_navy: {
    label: { ja: "MM-14 海軍型風 (ウクライナ)", en: "MM-14 Navy-inspired (Ukraine)" },
    note: {
      ja: "2017 年頃〜 4 色。紺の地に、淡い青と黒のピクセルの塊",
      en: "c. 2017– 4 colors. Pale blue and black pixel clusters on navy",
    },
    country: "ua",
    group: "digital",
    env: ["marine"],
    era: "2010s",
    svg: true,
  },
};

export const PRESET_KEYS = Object.keys(PRESET_META) as PresetKey[];

/** 実際に使われている国コード (PRESET_GROUPS と同じくタグ軸の並び順に使う) */
export const ALL_PRESET_COUNTRIES = Array.from(
  new Set(PRESET_KEYS.map((k) => PRESET_META[k].country)),
);

/** 国コードの表示名 (未知のコードはそのまま返す) */
