// 迷彩の由来の説明 (どの国が・いつ・何のために)。選択中カードと PresetPickerDrawer の詳細画面で表示する。
// summary は選択中カードに常時出すので 1〜2 文に収め、豆知識は trivia に 1 つだけ書く。
// 史実は sources で裏が取れることだけを書く。資料で割れる点・推測・商用図案はその旨を本文に明記する。
// ここで説明するのは実物の迷彩であり、アプリが生成する図案 (「〜風」) は複製ではない。

import type { PresetKey } from "@/core/camo.js";
import type { L10n } from "@/i18n/types";

export interface StorySource {
  label: string;
  url: string;
}

export interface PresetStory {
  /** 国・時期・目的 (1〜2 文) */
  summary: L10n;
  /** 豆知識 (1 つ) */
  trivia: L10n;
  /** 出典 (1 件以上) */
  sources: StorySource[];
}

const camopedia = (page: string, label = page.replaceAll("_", " ")): StorySource => ({
  label: `Camopedia: ${label}`,
  url: `https://camopedia.org/index.php/${page}`,
});
const wikipedia = (page: string): StorySource => ({
  label: `Wikipedia: ${page.replaceAll("_", " ")}`,
  url: `https://en.wikipedia.org/wiki/${page}`,
});

export const PRESET_STORIES: Record<PresetKey, PresetStory> = {
  woodland: {
    summary: {
      ja: "米軍が 1981 年から量産した、温帯の森林向けの標準迷彩。ベトナム戦争期の ERDL 迷彩の柄を約 60% 拡大して作られた。",
      en: "The US military's standard camouflage for temperate woodland, mass-produced from 1981. It enlarges the Vietnam-era ERDL pattern by about 60%.",
    },
    trivia: {
      ja: "世界で最も多く模倣・改変された迷彩の一つで、「迷彩柄」と聞いて多くの人が思い浮かべる姿の原型。",
      en: "It is one of the most copied and modified camouflage patterns ever made, and what many people picture when they hear the word “camo”.",
    },
    sources: [camopedia("USA")],
  },
  cce: {
    summary: {
      ja: "フランス軍が 1990 年代初めに採用した、ヨーロッパの森林向け迷彩。CCE は「中央ヨーロッパ迷彩」の略。",
      en: "Adopted by the French military in the early 1990s for European woodland. CCE stands for “Camouflage Centre Europe”.",
    },
    trivia: {
      ja: "配色は米軍の M81 ウッドランドに近いが、柄はフランスらしい太い横縞ぎみに作られている。",
      en: "Its colors are close to the US M81 Woodland, but the shapes keep a heavier, more striped French look.",
    },
    sources: [camopedia("France"), wikipedia("Lizard_(camouflage)")],
  },
  erdl: {
    summary: {
      ja: "米陸軍の工兵研究開発所 (ERDL) が 1948 年に設計したジャングル迷彩。長く眠っていたが、1967 年からベトナムの偵察部隊や特殊部隊で使われた。",
      en: "A jungle pattern designed in 1948 by the US Army's Engineer Research and Development Laboratory. Shelved for years, it reached reconnaissance and Special Forces units in Vietnam from 1967.",
    },
    trivia: {
      ja: "緑の濃い低地に向くことから、緑の多い版は「lowland」と呼ばれる。兵士の間では「リーフ」や「フラワーパワー」の愛称もあった。",
      en: "The green-dominant version is called “lowland” because it suits lush low country. Troops also nicknamed it “leaf” and even “flower power”.",
    },
    sources: [camopedia("USA")],
  },
  erdl_highland: {
    summary: {
      ja: "1968 年に登場した ERDL 迷彩の茶色優勢版。東南アジアの岩がちな山岳地帯に向くとされ、「highland」と呼ばれる。",
      en: "A brown-dominant version of ERDL released in 1968. It is called “highland” for its suitability to the rocky mountains of Southeast Asia.",
    },
    trivia: {
      ja: "ERDL の生地は印刷ローラーのずれが多く、柄の縁に影のような輪郭が出たものが残っている。",
      en: "Printing rollers often slipped when ERDL fabric was made, leaving shadow-like outlines around many of the shapes.",
    },
    sources: [camopedia("USA")],
  },
  dcu: {
    summary: {
      ja: "米軍が 1990 年代初めから本格配備した砂漠迷彩。植物の少ない砂地に合わせ、それまでの 6 色砂漠迷彩に代わって採用された。",
      en: "A US desert pattern fielded in quantity from the early 1990s. Made for sandy, sparsely vegetated ground, it replaced the earlier six-color desert pattern.",
    },
    trivia: {
      ja: "愛称は「コーヒーステイン (コーヒーのしみ)」。湾岸戦争にはほとんど間に合わず、ごく少数だけが届いた。",
      en: "Nicknamed “coffee stain”, it came almost too late for the Gulf War: only a few examples are known to have reached troops there.",
    },
    sources: [camopedia("USA"), wikipedia("Desert_Camouflage_Uniform")],
  },
  dbdu: {
    summary: {
      ja: "米陸軍が中東への派兵を想定して 1960 年代半ばから研究した砂漠迷彩。主に 1981〜1991 年に生産され、湾岸戦争やソマリアで使われた。",
      en: "A desert pattern the US Army began researching in the mid-1960s in case of deployment to the Middle East. Produced mainly from 1981 to 1991, it was worn in the Gulf War and Somalia.",
    },
    trivia: {
      ja: "手本になったのは中東ではなくカリフォルニアの岩砂漠。小石を表す黒い斑点から「チョコチップ」の愛称で知られる。",
      en: "It was modeled on California's rocky deserts, not the Middle East. The black pebble marks earned it the nickname “chocolate chip”.",
    },
    sources: [camopedia("USA")],
  },
  auscam: {
    summary: {
      ja: "オーストラリアが自国の地形に合わせて開発し、1980 年代半ばに採用した迷彩。乾いた大地と低木に合う、明るい黄土色が基調。",
      en: "Developed by Australia to suit its own landscape and adopted in the mid-1980s. Its light khaki base matches dry ground and scrub.",
    },
    trivia: {
      ja: "柄の一部がウサギの絵に見えることから「バニーカム」とも呼ばれる。",
      en: "It is also called “bunny cam”, because some of the shapes look like cartoon rabbits.",
    },
    sources: [camopedia("Australia")],
  },
  jgsdf2: {
    summary: {
      ja: "陸上自衛隊が 1991 年から導入した迷彩。それまで主に空挺部隊などに限られていた迷彩服が、これを機に部隊全体へ広まった。",
      en: "Introduced by the Japan Ground Self-Defense Force in 1991. Camouflage uniforms, first issued only to airborne troops, became standard across most of the force at this point.",
    },
    trivia: {
      ja: "丸い斑点を重ねる作りはドイツのフレックターンを基にしたとされる。海外の収集家の間では「Jieitai (自衛隊)」と呼ばれる。",
      en: "Its dotted structure is said to be based on German Flecktarn. Collectors abroad call it “Jieitai”, Japanese for “Self-Defense Forces”.",
    },
    sources: [camopedia("Japan")],
  },
  frogskin: {
    summary: {
      ja: "太平洋戦線のジャングル戦のため、米軍が 1942 年に急いで導入した迷彩。両面仕様の表側で、主に海兵隊が使った。",
      en: "Rushed into US service in 1942 for jungle fighting in the Pacific. This is the front of a reversible fabric used mostly by the Marine Corps.",
    },
    trivia: {
      ja: "デザインしたのは軍人ではなく、園芸家で雑誌の庭園担当編集者だったノーベル・ギレスピー。",
      en: "It was designed not by a soldier but by Norvell Gillespie, a horticulturist and magazine garden editor.",
    },
    sources: [camopedia("USA")],
  },
  frogskin_beach: {
    summary: {
      ja: "1942 年に米軍が導入した両面迷彩の裏側。ジャングルに入る前の砂浜などで使えるよう、茶色を基調にしている。",
      en: "The reverse side of the reversible camouflage the US introduced in 1942. Its brown tones were meant for beaches rather than jungle.",
    },
    trivia: {
      ja: "服を裏返すだけで緑のジャングル面と切り替えられた。同じ柄は、両面仕様のポンチョ兼簡易テントにも使われた。",
      en: "Turning the garment inside out switched it to the green jungle side. The same print was used on a reversible poncho that doubled as a shelter.",
    },
    sources: [camopedia("USA")],
  },
  dpm: {
    summary: {
      ja: "英国軍が 1966 年に導入し、2010 年代まで使い続けた標準迷彩。DPM は「輪郭を分断する柄の生地」という意味。",
      en: "The British military's standard camouflage, introduced in 1966 and used into the 2010s. DPM stands for “Disruptive Pattern Material”.",
    },
    trivia: {
      ja: "40 年以上使われた長寿の迷彩で、世界各国に模倣された。後継の MTP にも DPM の形が受け継がれている。",
      en: "In service for over 40 years, it was copied around the world. Its shapes live on in its successor, MTP.",
    },
    sources: [camopedia("United_Kingdom")],
  },
  ddpm: {
    summary: {
      ja: "英国軍の DPM を砂漠向けの 2 色にした迷彩。1990〜91 年の湾岸戦争に合わせて急いで支給された。",
      en: "A two-color desert version of British DPM, issued in a hurry for the Gulf War of 1990–91.",
    },
    trivia: {
      ja: "英国は 1980 年代に 4 色の砂漠版を作ったが、自軍では使わずイラクに販売していた。2 色版はその後に作られた。",
      en: "Britain had made a four-color desert version in the 1980s, but sold it to Iraq instead of issuing it. The two-color version came later.",
    },
    sources: [camopedia("United_Kingdom")],
  },
  tigerstripe: {
    summary: {
      ja: "1960 年代、ベトナム戦争で南ベトナム軍の精鋭部隊が着て広まったジャングル迷彩。原型は、フランス軍のリザード迷彩を基に 1957 年に作られた海兵隊用の柄。",
      en: "A jungle pattern spread in the 1960s by elite South Vietnamese units in the Vietnam War. Its forerunner was a 1957 marine corps pattern based on French lizard camouflage.",
    },
    trivia: {
      ja: "名前の由来は虎の毛皮に似た縞。生地の多くは日本 (沖縄を含む) や韓国、台湾、タイで作られていた。",
      en: "It is named for its resemblance to a tiger's coat. Much of the fabric was made in Japan (including Okinawa), South Korea, Taiwan and Thailand.",
    },
    sources: [camopedia("Tiger_stripe"), wikipedia("Lizard_(camouflage)")],
  },
  brushstroke: {
    summary: {
      ja: "ローデシア (現ジンバブエ) の治安部隊が 1960 年代半ばから使った迷彩。アフリカの低木地帯に合わせ、砂色の地に緑と茶の太い筆跡を重ねた。",
      en: "Used by the security forces of Rhodesia (now Zimbabwe) from the mid-1960s. Broad green and brown strokes on a sandy base suit the African bush.",
    },
    trivia: {
      ja: "デザインしたのは、現地の繊維会社に勤めていたディ・キャメロンとされる。米海兵隊が MARPAT を開発する際にも、ローデシアの迷彩が参考候補に残った。",
      en: "It is credited to Di Cameron of a local textile company. A Rhodesian design was also among the samples shortlisted when the US Marines developed MARPAT.",
    },
    sources: [camopedia("Rhodesia"), wikipedia("Rhodesian_Brushstroke"), wikipedia("MARPAT")],
  },
  lizard: {
    summary: {
      ja: "フランス軍の空挺部隊が 1950 年代初めから使い、アルジェリア戦争で有名になった迷彩。横縞で、立った人の縦長の輪郭を崩す。",
      en: "Worn by French airborne troops from the early 1950s and made famous by the Algerian War. Its horizontal strokes break up the upright shape of a standing person.",
    },
    trivia: {
      ja: "フランスでの呼び名は「ヒョウ柄」。「リザード (トカゲ)」は、これを着た空挺兵のあだ名が迷彩の名前として広まったもの。",
      en: "The French called it “leopard”. “Lizard” was a nickname for the paratroopers who wore it, and later stuck to the pattern itself.",
    },
    sources: [camopedia("Lizard"), wikipedia("Lizard_(camouflage)")],
  },
  marpat: {
    summary: {
      ja: "米海兵隊が 2002 年に正式導入した、森林向けのデジタル迷彩。細かな四角の集まりで、自然の中のまだらな質感や曖昧な境界をまねる。",
      en: "A digital woodland pattern the US Marine Corps introduced in 2002. Small rectangles imitate the dappled textures and rough edges found in nature.",
    },
    trivia: {
      ja: "隠れるだけでなく「海兵隊だと一目で分かる」ことも狙いだった。柄の中には海兵隊の小さな紋章が入っている。",
      en: "Besides concealment, it was meant to make Marines instantly recognizable. A tiny Marine Corps emblem is hidden in the pattern.",
    },
    sources: [wikipedia("MARPAT"), camopedia("USA")],
  },
  marpat_desert: {
    summary: {
      ja: "米海兵隊が森林版とあわせて導入した、砂漠向けのデジタル迷彩。それまでの 3 色砂漠迷彩を置き換えた。",
      en: "The desert counterpart of the US Marine Corps' digital woodland pattern. It replaced the three-color desert uniform.",
    },
    trivia: {
      ja: "2001 年ごろの試作品には灰色が混ざっていたが、正式版では外された。",
      en: "Prototypes from around 2001 included patches of grey, which were dropped from the final version.",
    },
    sources: [wikipedia("MARPAT"), camopedia("USA")],
  },
  aor1: {
    summary: {
      ja: "米海軍の特殊部隊などが砂漠で使うデジタル迷彩。海兵隊の MARPAT を基にし、2010 年に海軍の作業服 Type II として採用された。",
      en: "A digital desert pattern for US Navy special operations and similar units. Derived from MARPAT, it was adopted in 2010 as the Navy Working Uniform Type II.",
    },
    trivia: {
      ja: "AOR は「担当区域 (Area of Responsibility)」の略。海軍全体には行き渡らず、着用は特殊部隊などに限られる。",
      en: "AOR stands for “Area of Responsibility”. It was never issued Navy-wide; only specialized units wear it.",
    },
    sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  },
  aor2: {
    summary: {
      ja: "米海軍が森林などの緑の多い環境向けに採用したデジタル迷彩。2010 年に特殊部隊などで使われ始め、2019 年に海軍全体の標準作業服になった。",
      en: "A US Navy digital pattern for greener, temperate environments. First used by special operations units in 2010, it became the standard working uniform for the whole Navy in 2019.",
    },
    trivia: {
      ja: "基になった海兵隊の MARPAT は柄が横向きだが、こちらは縦向きに並ぶ。",
      en: "The MARPAT woodland pattern it derives from runs horizontally; this one runs vertically.",
    },
    sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  },
  ucp: {
    summary: {
      ja: "米陸軍が 2004 年に採用した、市街地・砂漠・森林を 1 着でまかなうためのデジタル迷彩。多くの環境で目立つと批判され、2019 年に廃止された。",
      en: "Adopted by the US Army in 2004 as one digital pattern for city, desert and woodland. Criticized for standing out in most of them, it was retired in 2019.",
    },
    trivia: {
      ja: "事前の試験で勝ったのは別の迷彩だった。UCP は、ほかの迷彩との比較試験をしないまま採用された。",
      en: "A different pattern had won the Army's trials. UCP was adopted without being field-tested against other patterns.",
    },
    sources: [wikipedia("Universal_Camouflage_Pattern"), camopedia("USA")],
  },
  cadpat: {
    summary: {
      ja: "カナダ軍が 1990 年代後半に採用した温帯林向けの迷彩。コンピューターで作られ、実戦部隊に採用された世界初のデジタル迷彩とされる。",
      en: "Adopted by the Canadian military in the late 1990s for temperate woodland. Computer-generated, it is regarded as the first digital camouflage adopted for operational use.",
    },
    trivia: {
      ja: "米海兵隊の MARPAT はこれを基に開発された。カナダの兵士の間では「レリッシュ (ピクルスの薬味)」とも呼ばれる。",
      en: "The US Marines based MARPAT on it. Some Canadian soldiers call it “relish”.",
    },
    sources: [wikipedia("CADPAT"), camopedia("Canada")],
  },
  pla07: {
    summary: {
      ja: "中国人民解放軍が 2007 年に導入した、一般部隊向けの汎用デジタル迷彩。それまでの 87 式迷彩に代わって採用された。",
      en: "A general-purpose digital pattern introduced by China's People's Liberation Army in 2007 for regular troops, replacing the older Type 87 camouflage.",
    },
    trivia: {
      ja: "07 式には汎用のほか、砂漠・林地・海洋・市街地などの配色がある。2021 年に後継の「星空迷彩」が発表された。",
      en: "The Type 07 family also has desert, woodland, ocean and urban versions. Its successor, the “Starry Sky” camouflage, was announced in 2021.",
    },
    sources: [camopedia("China")],
  },
  pla07_ocean: {
    summary: {
      ja: "中国海軍の艦艇乗員と海軍陸戦隊に向けた、07 式迷彩の青色版。2007 年に、それまでの青いウッドランド系の迷彩に代わって導入された。",
      en: "The blue version of Type 07 for Chinese naval crews and marines. In 2007 it replaced an earlier blue woodland-style pattern.",
    },
    trivia: {
      ja: "中国の海軍陸戦隊は 1990 年代から青い迷彩を使っており、色は 07 式でも引き継がれた。",
      en: "Chinese marines had worn blue camouflage since the 1990s, and Type 07 kept the color.",
    },
    sources: [camopedia("China")],
  },
  emr: {
    summary: {
      ja: "ロシア軍が 2008 年に導入したデジタル迷彩。軍の各部門で共通に使う迷彩として作られ、2011 年から本格的に配備された。",
      en: "A digital pattern Russia introduced in 2008 as a common camouflage for all its armed forces. Full-scale adoption began in 2011.",
    },
    trivia: {
      ja: "EMR は「統一迷彩配色」を意味するロシア語の略。「デジタルフローラ」や「テトリス」の愛称もある。",
      en: "EMR abbreviates the Russian for “Unified Camouflage Coloration”. It is also nicknamed “digital flora” and “Tetris”.",
    },
    sources: [camopedia("Russia")],
  },
  splinter: {
    summary: {
      ja: "ドイツ軍が 1931 年から生産した、量産型の軍用迷彩としては最初期のもの。はじめは服ではなく、携帯テントを兼ねる三角形の布に使われた。",
      en: "One of the earliest mass-produced military camouflages, made in Germany from 1931. It was first printed not on clothing but on a triangular cloth that doubled as a tent section.",
    },
    trivia: {
      ja: "三角の布は 4 枚をボタンでつなぐと 4 人用テントになった。戦後の西ドイツ軍も、1950 年代に似た柄を短期間使っている。",
      en: "Four of the triangles buttoned together made a four-man tent. Postwar West Germany briefly used a similar pattern in the 1950s.",
    },
    sources: [camopedia("Germany_(Third_Reich)"), camopedia("Germany")],
  },
  strichtarn: {
    summary: {
      ja: "東ドイツ軍が 1965 年から、国がなくなる 1990 年まで使った迷彩。灰緑の地に、雨のような茶色の縦線だけを並べている。",
      en: "Used by the East German army from 1965 until the country ceased to exist in 1990. It is nothing but rain-like brown dashes on grey-green.",
    },
    trivia: {
      ja: "ポーランドやチェコスロバキアなど、当時の東側諸国では雨のような柄が好まれた。第二次大戦期のドイツ迷彩にある雨線の影響とみられている。",
      en: "“Rain” patterns were common across the Warsaw Pact, including Poland and Czechoslovakia. The idea probably came from the rain lines in German WWII camouflage.",
    },
    sources: [camopedia("East_Germany")],
  },
  desert_night: {
    summary: {
      ja: "米軍が 1980 年代に支給した、夜の砂漠専用の迷彩。ソ連製の暗視装置に映りにくくするための格子柄で、防寒を兼ねて昼用の迷彩服の上に着た。",
      en: "A US pattern issued in the 1980s solely for desert nights. The grid was meant to confuse Soviet night vision devices, and the garments were worn over daytime uniforms for warmth.",
    },
    trivia: {
      ja: "暗視装置の進歩に追い越され、湾岸戦争中の海兵隊の試験では、昼用の砂漠迷彩より見つかりやすいという結果が出た。",
      en: "Night vision soon outpaced it: in a Marine test during the Gulf War, it was less effective than the daytime desert uniform.",
    },
    sources: [wikipedia("Desert_Night_Camouflage"), camopedia("USA")],
  },
  berezka: {
    summary: {
      ja: "ソ連軍が 1968 年に導入した、偵察部隊や空挺部隊などが使うつなぎ服の迷彩。階段状の明るい斑で、人の輪郭を崩す。",
      en: "Introduced by the Soviet army in 1968 on coveralls for reconnaissance, airborne and similar troops. Bright stair-stepped patches break up the human outline.",
    },
    trivia: {
      ja: "「ベリョースカ」は白樺の意味で、「太陽のうさぎ (木漏れ日)」の愛称もある。初期の服は、裏面が暗視装置対策とされる格子柄だった。",
      en: "“Berezka” means birch; another nickname is “sun bunnies”, after dappled sunlight. Early suits had a grid print on the reverse, reputedly to counter night vision.",
    },
    sources: [camopedia("USSR"), wikipedia("Kamuflirovannyi_Letnyi_Maskirovochnyi_Kombinezon")],
  },
  nwu1: {
    summary: {
      ja: "米海軍が 2008 年末から 2019 年まで使った作業服の柄。身を隠すためではなく、ペンキや油の汚れを目立たせず、海軍らしさを出すのが目的だった。",
      en: "The US Navy's working uniform pattern from late 2008 to 2019. It was not meant to hide anyone, but to mask paint and oil stains and give the Navy its own look.",
    },
    trivia: {
      ja: "愛称は「ブルーベリー」。艦上で着るには燃えにくさが足りなかった。陸上でも青い柄が戦術的な環境に向かず、緑の AOR2 柄に統一された。",
      en: "Nicknamed “blueberries”, it lacked the flame resistance needed aboard ship, and its blue pattern did not suit tactical settings ashore, where the green AOR2 uniform took over.",
    },
    sources: [wikipedia("Navy_Working_Uniform"), camopedia("USA")],
  },
  flecktarn: {
    summary: {
      ja: "西ドイツ軍が 1976 年の試験で選び、1990 年前後に標準採用したヨーロッパの森林向け迷彩。小さな斑点の重なりで、色の境目をぼかす。",
      en: "Selected in West German trials in 1976 and made standard around 1990 for European woodland. Overlapping small spots blur the edges between colors.",
    },
    trivia: {
      ja: "名前はドイツ語の「斑点 (Fleck)」と「偽装 (Tarnung)」から。デンマークや日本など、各国の迷彩の手本にもなった。",
      en: "The name joins the German words for “spot” (Fleck) and “camouflage” (Tarnung). It inspired patterns in Denmark, Japan and elsewhere.",
    },
    sources: [camopedia("Flecktarn"), camopedia("Germany")],
  },
  wuestentarn: {
    summary: {
      ja: "ドイツ軍がフレックターンを砂漠向けの 3 色にした迷彩。ソマリア派遣などを見すえて 1993 年に試験が始まり、1990 年代末に正式版となった。",
      en: "The German military's three-color desert version of Flecktarn. Trials began in 1993 ahead of deployments such as Somalia, and the official version followed in the late 1990s.",
    },
    trivia: {
      ja: "ドイツ語で「砂漠迷彩」の意味。初期には「トロペンターン (熱帯迷彩)」とも呼ばれたが、これは別の熱帯用フレックターンの愛称でもある。",
      en: "The name means “desert camouflage”. It was first nicknamed “Tropentarn” (tropical camouflage), a name also given to a separate hot-weather Flecktarn.",
    },
    sources: [camopedia("Germany"), wikipedia("Flecktarn")],
  },
  tibetarn: {
    summary: {
      ja: "中国軍が 2003 年ごろに導入した高原向けの迷彩。ドイツのフレックターンの柄を茶色中心に塗り替えたもので、チベットや内モンゴルなどの部隊が使った。",
      en: "A plateau pattern the Chinese military introduced around 2003. It recolors German Flecktarn in browns and was used by units in Tibet, Inner Mongolia and elsewhere.",
    },
    trivia: {
      ja: "「Tibetarn」は収集家が付けた愛称で、中国での呼び名は「03 式高原迷彩」とされる。2007 年以降、07 式の砂漠版に置き換えられた。",
      en: "“Tibetarn” is a collectors' nickname; the design is known as the Type 03 Plateau pattern. The Type 07 arid version replaced it from 2007.",
    },
    sources: [camopedia("China"), wikipedia("Flecktarn")],
  },
  arid_flecktarn: {
    summary: {
      ja: "ドイツの用品メーカー Mil-Tec が 2013 年に発売した商用迷彩。フレックターンの柄に、マルチカムに似た乾燥地向けの配色を組み合わせた。",
      en: "A commercial pattern released in 2013 by the German brand Mil-Tec. It pairs Flecktarn shapes with dry-terrain colors resembling MultiCam.",
    },
    trivia: {
      ja: "軍の採用例は知られていない。軍用迷彩を基に、民間向けに作られた配色の一つ。",
      en: "No military is known to have adopted it. It is a civilian-market colorway of a military design.",
    },
    sources: [wikipedia("Flecktarn")],
  },
  m84: {
    summary: {
      ja: "デンマーク軍が 1984 年に採用した、自国の森林向け迷彩。ドイツのフレックターンの柄を使い、色を 5 色から 3 色に減らした。",
      en: "Adopted by the Danish military in 1984 for the country's own woodland. It uses the German Flecktarn shapes but cuts the colors from five to three.",
    },
    trivia: {
      ja: "本家ドイツが正式採用する前に、デンマークが先に標準の迷彩にした。後継はマルチカム系の M/11。",
      en: "Denmark made it standard before Germany formally adopted the original. It was succeeded by M/11, the Danish version of MultiCam.",
    },
    sources: [wikipedia("M84_camouflage_pattern"), camopedia("M/84")],
  },
  m01dk: {
    summary: {
      ja: "デンマーク軍が 2001 年に、アフガニスタン派遣に向けて T/99 を改良した砂漠迷彩。柄は森林用の M/84 と同じで、色だけが違う。",
      en: "A desert pattern refined from the T/99 in 2001 for Danish troops in Afghanistan. The shapes match the woodland M/84; only the colors differ.",
    },
    trivia: {
      ja: "イラクでも使われたが、2010 年代に乾燥地と緑地を兼ねるマルチカム系の M/11 に置き換えられた。",
      en: "It also served in Iraq before M/11, a MultiCam pattern covering both dry and green terrain, replaced it in the 2010s.",
    },
    sources: [wikipedia("M84_camouflage_pattern"), camopedia("Denmark")],
  },
  t99dk: {
    summary: {
      ja: "デンマーク軍初の砂漠版 M/84。エチオピアとエリトリアでの国連平和維持活動に派遣された部隊に支給された。",
      en: "Denmark's first desert version of M/84, issued to troops sent on the UN peacekeeping mission in Ethiopia and Eritrea.",
    },
    trivia: {
      ja: "支給の時期は資料により 1999 年と 2000 年に分かれる。改良されて 2001 年の M/01 になった。",
      en: "Sources differ on whether it was issued in 1999 or 2000. It was refined into the M/01 in 2001.",
    },
    sources: [wikipedia("M84_camouflage_pattern"), camopedia("Denmark")],
  },
  flectar_d: {
    summary: {
      ja: "ロシアの民間企業が 2006 年に出した迷彩。デンマークの M/84 によく似た柄で、空挺部隊や一部の特殊部隊が使った。",
      en: "Released in 2006 by a private Russian company. Very similar to the Danish M/84, it has been used by airborne troops and some special operations units.",
    },
    trivia: {
      ja: "末尾の D はデンマークの頭文字。ロシアでは「北」や「ウキクサ」を意味する名前でも呼ばれる。",
      en: "The D stands for Denmark. In Russia it also goes by names meaning “north” and “duckweed”.",
    },
    sources: [camopedia("Russia"), wikipedia("Flecktarn")],
  },
  schneetarn: {
    summary: {
      ja: "ドイツの TacGear 社が販売する、雪原向けの商用迷彩。デンマークの M/84 の柄を基に、白地へ黒とオリーブの斑を置いた。",
      en: "A commercial snow pattern sold by the German company TacGear. Based on the Danish M/84, it sets black and olive spots on white.",
    },
    trivia: {
      ja: "民生品だが、フランス陸軍の第 13 竜騎兵落下傘連隊が雪中で使うとされる。登場時期は確認できておらず、年代は仮の分類。",
      en: "Though a commercial product, it is reportedly used in snow by France's 13th Parachute Dragoon Regiment. Its release date is unconfirmed, so the era shown here is provisional.",
    },
    sources: [wikipedia("Flecktarn"), wikipedia("M84_camouflage_pattern")],
  },
  m84urban: {
    summary: {
      ja: "デンマークの M/84 を白・灰・黒の市街地風にした商用の配色。軍の制式迷彩ではなく、民間向けに作られた。",
      en: "A commercial colorway that turns the Danish M/84 into urban greys. It was made for the civilian market, not as military issue.",
    },
    trivia: {
      ja: "発売元や登場時期を示す確かな資料は見つかっておらず、このアプリでの年代は仮の分類。",
      en: "We found no reliable source for who first sold it or when, so the era shown here is provisional.",
    },
    sources: [wikipedia("M84_camouflage_pattern")],
  },
  m05: {
    summary: {
      ja: "フィンランド国防軍の森林迷彩。自国の森の写真をデジタル処理して 4 色にまとめたもので、2007 年ごろから部隊に行き渡った。",
      en: "The Finnish Defence Forces' woodland pattern. Photos of Finnish forests were digitally reduced to four colors, and troops received it from around 2007.",
    },
    trivia: {
      ja: "濃い灰色は森の中の影を表す。図案は軍が権利を管理していたが、2016 年から民間でも使えるようになった。",
      en: "The charcoal grey represents forest shadows. Once restricted by the military, the design became available to the public in 2016.",
    },
    sources: [wikipedia("M05"), camopedia("Finland")],
  },
  m05_snow: {
    summary: {
      ja: "フィンランド国防軍の雪原用迷彩。森林用 M05 を 2 色にした柄で、通常の戦闘服の上に重ねて着る。",
      en: "The Finnish Defence Forces' snow pattern. A two-color version of the woodland M05, it is worn over the regular combat uniform.",
    },
    trivia: {
      ja: "強い降雪の中では、数十メートル先の人にも気付きにくくなるとされる。",
      en: "In dense snowfall it is said to make a person hard to spot from only a few dozen meters away.",
    },
    sources: [wikipedia("M05"), camopedia("Finland")],
  },
  multicam: {
    summary: {
      ja: "米国の Crye Precision 社が、米陸軍の研究所と協力して 2002 年に発表した迷彩。環境ごとに服を替えず、1 着で幅広い地形に対応することを目指した。",
      en: "Unveiled in 2002 by the US company Crye Precision, working with a US Army laboratory. The aim was one uniform for many kinds of terrain.",
    },
    trivia: {
      ja: "2004 年の選定では UCP に敗れたが、特殊部隊で評価され、2010 年にアフガニスタン派遣部隊向けに採用された。",
      en: "It lost out to UCP in 2004, but won favor with special operations units and was chosen in 2010 for US troops in Afghanistan.",
    },
    sources: [wikipedia("MultiCam"), camopedia("Multicam", "MultiCam"), camopedia("USA")],
  },
  ocp: {
    summary: {
      ja: "米陸軍が UCP に代えて 2015 年に採用した、現行の標準迷彩。幅広い環境で使えるよう、マルチカムの前身「スコーピオン」を改良した。",
      en: "The US Army's current standard, adopted in 2015 to replace UCP. It refines “Scorpion”, the forerunner of MultiCam, for use across many environments.",
    },
    trivia: {
      ja: "マルチカムの採用は使用料の問題で見送られたとされ、軍が権利を持つこちらが選ばれた。見た目はよく似ているが、縦の茎のような柄がない。",
      en: "MultiCam was reportedly passed over because of licensing fees, so the Army chose a design it owns. The two look alike, but OCP lacks MultiCam's vertical elements.",
    },
    sources: [wikipedia("Operational_Camouflage_Pattern"), camopedia("USA")],
  },
  vegetato: {
    summary: {
      ja: "イタリア軍が 2004 年から採用した森林向けの標準迷彩。それまで使っていた複数の迷彩を置き換えた。",
      en: "The Italian military's standard woodland camouflage, adopted from 2004. It replaced several older patterns.",
    },
    trivia: {
      ja: "名前はイタリア語で「植生」に由来する。陸軍では、2025 年に発表された複数地形向けの新迷彩への切り替えが決まっている。",
      en: "The name comes from the Italian for “vegetation”. The army has announced a switch to a new multi-terrain pattern unveiled in 2025.",
    },
    sources: [camopedia("Italy")],
  },
  wz93: {
    summary: {
      ja: "ポーランド軍が 1993 年から使う、中央ヨーロッパの森林向け迷彩。緑の草木、茶色の樹皮や土、黒い影を 4 色で表す。",
      en: "In Polish service since 1993, for Central European woodland. Its four colors stand for greenery, bark and soil, and shadow.",
    },
    trivia: {
      ja: "「パンテラ」はポーランド語で「豹」。もとは特殊部隊 GROM のための柄で、大統領が演習で着たのを機に全軍へ広まったとされる。",
      en: "“Pantera” is Polish for “panther”. Made for the special forces unit GROM, it reportedly spread to the whole military after the president wore it at an exercise.",
    },
    sources: [wikipedia("Wz._93_Pantera"), camopedia("Poland")],
  },
  taz83: {
    summary: {
      ja: "スイス軍が 1983 年に導入した戦闘服の迷彩。1957 年から使っていた赤の目立つ柄を引き継ぎ、1990 年代初めに TAZ 90 へ置き換えられた。",
      en: "Used on a Swiss combat uniform introduced in 1983. It carried on a strikingly red design in use since 1957 and gave way to the TAZ 90 in the early 1990s.",
    },
    trivia: {
      ja: "原型は、第二次大戦末期のドイツの迷彩「ライバームスター」。スイス兵には「4 種の果物のパジャマ」と呼ばれた。",
      en: "It descends from Leibermuster, a German pattern from the end of WWII. Swiss soldiers called it “four-fruit pajamas”.",
    },
    sources: [wikipedia("Alpenflage"), camopedia("Switzerland")],
  },
  pla07_arid: {
    summary: {
      ja: "中国軍の 07 式迷彩のうち、砂漠や乾いた山岳地帯の部隊に向けた茶色の版。2007 年に登場した。",
      en: "The brown version of China's Type 07 camouflage, for troops in deserts and dry mountains. It appeared in 2007.",
    },
    trivia: {
      ja: "「ゴビ砂漠」迷彩とも呼ばれる。2009 年の建国 60 周年パレードでは特殊部隊が着て行進した。",
      en: "Often called the “Gobi desert” pattern, it was worn by special forces marching in the 60th National Day parade in 2009.",
    },
    sources: [camopedia("China"), wikipedia("Flecktarn")],
  },
  pla07_woodland: {
    summary: {
      ja: "中国軍が 2007 年から導入した 07 式迷彩のうち、緑の濃い林地向けの版。戦略ミサイル部隊の一部が着用した。",
      en: "The green woodland version of Type 07, the camouflage family China introduced from 2007. It was worn by some strategic rocket units.",
    },
    trivia: {
      ja: "布の写真を比べると、柄の形は汎用型ではなく海洋型と重なる (このアプリの制作時の照合による)。",
      en: "Comparing fabric photos while making this app, we found that its shapes match the ocean version, not the universal one.",
    },
    sources: [camopedia("China")],
  },
  pla07_urban: {
    summary: {
      ja: "中国軍が 2007 年から導入した 07 式迷彩のうち、市街地向けとされる青灰色の版。主に空軍と、その空挺部隊が使った。",
      en: "The blue-grey “urban” version of Type 07, the camouflage family China introduced from 2007, used mainly by the air force and its airborne troops.",
    },
    trivia: {
      ja: "名前は「城市 (都市)」迷彩だが、使う部隊から「空軍迷彩」とも呼ばれる。",
      en: "Though officially “urban”, it is unofficially known as “air force camouflage” after its users.",
    },
    sources: [camopedia("China")],
  },
  rok_granite: {
    summary: {
      ja: "韓国軍が 2010〜2011 年に導入したデジタル迷彩 (年は資料により異なる)。朝鮮半島の地形に多い花崗岩を手本にし、海兵隊を除く陸・海・空軍が使う。",
      en: "A digital pattern introduced by South Korea in 2010 or 2011, depending on the source. Modeled on the granite common on the Korean Peninsula, it is worn by the army, navy and air force, but not the marines.",
    },
    trivia: {
      ja: "試験では「花崗岩」「松」「岩」の 3 種類が比べられ、花崗岩の柄が選ばれた。海兵隊は独自の「波」模様を使う。",
      en: "Granite, pine and rock designs were tested, and granite won. The marines wear their own “wave” pattern.",
    },
    sources: [wikipedia("Granite_B"), camopedia("South_Korea")],
  },
  emr_desert: {
    summary: {
      ja: "ロシア軍の標準迷彩 EMR を、砂漠向けの色に変えた版。2016 年に、シリア派遣部隊の着用が報じられた。",
      en: "A desert colorway of EMR, Russia's standard camouflage. In 2016, Russian troops in Syria were reported to be wearing it.",
    },
    trivia: {
      ja: "EMR は、色を変えるだけでさまざまな地形に対応できるように設計された。ほかに冬用や市街地用もある。",
      en: "EMR was designed so that changing the colors adapts it to different terrain. Winter and urban versions also exist.",
    },
    sources: [wikipedia("EMR_camouflage"), camopedia("Russia")],
  },
  m90: {
    summary: {
      ja: "スウェーデン軍が 1990 年前後に導入した迷彩。自国の森と平野に合わせた独自の柄で、直線で切った大きな多角形が特徴。",
      en: "Introduced by the Swedish military around 1990. A home-grown design for the country's forests and plains, it is known for its large, straight-edged polygons.",
    },
    trivia: {
      ja: "もとは戦闘機や車両のための迷彩で、人の体に合わせて 66 分の 1 に縮小された。スウェーデンでは「落ち葉の山」の愛称がある。",
      en: "It began as camouflage for aircraft and vehicles and was scaled down 1:66 to fit a person. Its Swedish nickname means “leaf pile”.",
    },
    sources: [wikipedia("M90_(camouflage)"), camopedia("Sweden")],
  },
  mm14: {
    summary: {
      ja: "ウクライナ軍が 2014 年に導入した標準のデジタル迷彩。それまでの「ドゥボク」迷彩に代わって全軍で採用された。",
      en: "The Ukrainian military's standard digital pattern, introduced in 2014. It replaced the earlier “Dubok” camouflage across the armed forces.",
    },
    trivia: {
      ja: "通称は「ピクセル」。2025 年にマルチカム系の MM-25 も発表されたが、2026 年に調達の中止が伝えられ、MM-14 が使われ続けている。",
      en: "It is commonly called “pixel”. A MultiCam-style pattern, MM-25, was announced in 2025, but its procurement was reported halted in 2026 and MM-14 remains in use.",
    },
    sources: [camopedia("Ukraine"), wikipedia("MM-14"), wikipedia("Dubok_(camouflage)")],
  },
  mtp: {
    summary: {
      ja: "英国軍が 2010 年から使う現行の標準迷彩。砂漠・緑地・山・市街地が入り混じるアフガニスタンで、1 着で通用することを目指した。",
      en: "The British military's current standard, in use since 2010. It was made to work as one uniform across Afghanistan's mix of desert, greenery, mountains and towns.",
    },
    trivia: {
      ja: "試験で最も優れていたマルチカムの配色を使い、形は英国伝統の DPM に近づけてある。森林用と砂漠用の DPM は、2013 年までに置き換えられた。",
      en: "It takes its colors from MultiCam, the best performer in trials, and its shapes from Britain's traditional DPM. By 2013 it had replaced both woodland and desert DPM.",
    },
    sources: [wikipedia("Multi-Terrain_Pattern"), camopedia("United_Kingdom")],
  },
  telo_mimetico: {
    summary: {
      ja: "イタリア軍が 1929 年に導入した、世界初の量産迷彩とされる柄。はじめはテントや雨具を兼ねる布に使われ、1942 年から空挺部隊の服にもなった。",
      en: "Introduced by the Italian army in 1929 and regarded as the first mass-produced camouflage. First printed on cloth for tents and rain ponchos, it was used for paratroopers' smocks from 1942.",
    },
    trivia: {
      ja: "名前はイタリア語で「迷彩の布」。1990 年代初めまで使われ、使用期間が世界で最も長い迷彩ともいわれる。",
      en: "The name is Italian for “camouflage cloth”. In use until the early 1990s, it is said to be the longest-serving camouflage in the world.",
    },
    sources: [wikipedia("Telo_mimetico"), camopedia("Italy")],
  },
  jasdf_digital: {
    summary: {
      ja: "航空自衛隊が 2009 年頃 (資料により「2000 年代後半」) から使う、灰色が基調のデジタル迷彩。格納庫やコンクリートの滑走路がある航空基地の中での効果も考えて開発されたとされる。",
      en: "A grey digital pattern worn by the Japan Air Self-Defense Force since about 2009 (one source says only “the late 2000s”). It is said to have been developed with air bases in mind, with their hangars and concrete runways.",
    },
    trivia: {
      ja: "自衛隊で最初のピクセル柄の迷彩とされる。日本語版 Wikipedia によれば、迷彩服ではなく「作業服改」という作業服の扱い。防衛装備庁の公示にも「作業服改，空」の品名があるが、柄までは書かれていない。",
      en: "It is regarded as the first pixelated camouflage in the Self-Defense Forces. According to Japanese Wikipedia, the outfit is classed as a work uniform (sagyōfuku-kai), not a camouflage uniform. A notice from the Acquisition, Technology & Logistics Agency lists an item named “sagyōfuku-kai, Air” but does not mention its pattern.",
    },
    sources: [
      camopedia("Japan"),
      {
        label: "Arms Web: 航空自衛隊スタイリングカタログ",
        url: "https://armsweb.jp/report/2549.html",
      },
      {
        label: "Wikipedia (ja): 航空自衛隊の個人装備",
        url: "https://ja.wikipedia.org/wiki/%E8%88%AA%E7%A9%BA%E8%87%AA%E8%A1%9B%E9%9A%8A%E3%81%AE%E5%80%8B%E4%BA%BA%E8%A3%85%E5%82%99",
      },
      {
        label: "防衛装備庁公示第 268 号 (2025)",
        url: "https://www.mod.go.jp/atla/souhon/supply/kouji/koubo/06-kouji-268.pdf",
      },
    ],
  },
  erbsentarn57: {
    summary: {
      ja: "オーストリア連邦軍が 1957 年に導入した戦闘服 Kampfanzug 57 の迷彩。それまでの制服 M 56 が、1956 年のハンガリー動乱に伴う出動で実戦に向かないと分かったことがきっかけだった。",
      en: "The camouflage of the Kampfanzug 57, the combat suit the Austrian army introduced in 1957. The earlier M 56 uniform had proved ill-suited to field use during the 1956 deployment prompted by the Hungarian uprising.",
    },
    trivia: {
      ja: "服の内側は白く、裏返すと冬の迷彩服になった。第二次大戦期のドイツの「エルプセンムスター（豆柄）」の影響を受けているが、その原図を基にしたものではないとされる。",
      en: "The inside was white, so the suit could be reversed for winter camouflage. The pattern was influenced by Germany's wartime “Erbsenmuster” (pea pattern) but is said not to be based on the original drawings.",
    },
    sources: [
      {
        label: "Bundesheer: Uniformen seit 1957",
        url: "https://www.bmlv.gv.at/abzeichen/uniformen_1957.shtml",
      },
      camopedia("Austria"),
    ],
  },
  m10rs: {
    summary: {
      ja: "セルビア軍が 2010 年秋から使うデジタル迷彩。軍事技術研究所 (VTI) が、先代の M-MDU-02 の柄を縮小して細かく崩し、ピクセル化した。",
      en: "A digital pattern used by the Serbian Army since fall 2010. The Military Technical Institute (VTI) scaled down, fragmented and pixelated the earlier M-MDU-02.",
    },
    trivia: {
      ja: "もとになった M-MDU-02 はユーゴスラビア時代の M89「オークリーフ」の形を受け継いでいるため、ピクセル化した今の柄にも 1989 年の図案の名残がある。",
      en: "M-MDU-02 itself kept the shapes of the Yugoslav-era M89 “oak leaf” design, so the pixelated pattern still carries traces of a 1989 print.",
    },
    sources: [
      camopedia("Serbia"),
      {
        label: "Joint Forces News: Serbian M-MDU-10 Camo",
        url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
      },
    ],
  },
  ttsmkk44: {
    summary: {
      ja: "ソ連が第二次世界大戦中の 1944 年に採用した 3 色の迷彩服の柄。戦中から 1950 年代にかけて、主に偵察・狙撃・国境警備の部隊が使ったとされる。ただし、戦場で実際に使われたかは不明とする資料もある。",
      en: "The pattern of a three-color camouflage suit introduced by the Soviet Union in 1944, during the Second World War. It is said to have been used mainly by reconnaissance, sniper and border units into the 1950s, though one source considers its wartime field use uncertain.",
    },
    trivia: {
      ja: "TTsMKK は「三色迷彩服」にあたるロシア語の略で、本来は柄ではなく服の名前。ドイツ軍の赤外線暗視装置への対策だったという説もあるが、確認されていない。",
      en: "TTsMKK abbreviates the Russian for “three-color camouflage suit”, so it names the garment rather than the pattern. One unconfirmed theory says it was meant to counter German infrared night vision.",
    },
    sources: [
      camopedia("USSR"),
      {
        label: "MegaCamo: Soviet and Russian Camouflage Nomenclature",
        url: "https://megacamo.com/russian-camouflage-nomenclature/",
      },
    ],
  },
  platanenmuster: {
    summary: {
      ja: "ナチス・ドイツの武装親衛隊が 1937 年頃から使った、両面プリントの被服の柄。表裏で春夏と秋冬の配色に分かれ、これは緑の入る夏側にあたる。",
      en: "A pattern printed on reversible garments used by Nazi Germany's Waffen-SS from about 1937. One side carried spring/summer colors and the other autumn/winter; this is the greener summer side.",
    },
    trivia: {
      ja: "「プラタナス」の名は当時の呼び名ではなく、戦後の収集家が付けたもの。使用の終わりは資料によって 1942 年とも 1944 年ともされる。",
      en: "“Plane tree” is not the period name; postwar collectors coined it. Sources give the end of its use as either 1942 or 1944.",
    },
    sources: [
      wikipedia("German_World_War_II_camouflage_patterns"),
      {
        label: "Wikipedia (de): Flecktarn",
        url: "https://de.wikipedia.org/wiki/Flecktarn",
      },
    ],
  },
  erbsenmuster44: {
    summary: {
      ja: "ドイツで 1944 年 3 月に導入された、季節を問わず使うための迷彩。名前は「エンドウ豆の柄」の意味で、武装親衛隊の被服に使われた。",
      en: "Introduced in Germany in March 1944 for use in all seasons. The name means “pea pattern”, and it was printed for Waffen-SS clothing.",
    },
    trivia: {
      ja: "生地の種類が多く、色の違う布が数多く残っている。資料では、意図した配色違いではなく生産上のばらつきとみられている。",
      en: "It was printed on many kinds of fabric, and surviving cloth varies widely in color. That is put down to production differences rather than separate color versions.",
    },
    sources: [
      camopedia("Germany_(Third_Reich)"),
      wikipedia("German_World_War_II_camouflage_patterns"),
    ],
  },
  puma89: {
    summary: {
      ja: "ポーランド軍が 1989 年に採用した迷彩。爬虫類の皮膚のような柄で、1993 年頃から wz.93 パンテラに置き換えられた。",
      en: "Adopted by the Polish military in 1989, with a design like reptile skin. The wz. 93 Pantera began to replace it around 1993.",
    },
    trivia: {
      ja: "ポーランド語で「蛙」を意味する「ジャバ (Żaba)」の名でも知られる。英語圏の収集家は「レプタイル（爬虫類）」と呼ぶ。",
      en: "It is also known as Żaba, Polish for “frog”. English-speaking collectors call it the “reptile” pattern.",
    },
    sources: [camopedia("Poland"), wikipedia("Wz._89_Puma")],
  },
  moro68: {
    summary: {
      ja: "ポーランド人民軍が 1968 年に導入し、1980 年代末まで使った柄の陸軍版。灰緑の地に虫のような短い線が並び、空軍・海軍や警察には線の色を変えた版があった。",
      en: "The army version of a pattern the Polish People's Army introduced in 1968 and wore until the late 1980s. Worm-like marks cover a grey-green ground; the air force, navy, and police had versions with marks in other colors.",
    },
    trivia: {
      ja: "ポーランドでは「モロ」が迷彩服全般を指す言葉としても広まった。名前の由来は、作業・保護服を意味する語の略とも、布地の名「モーラ」とも言われ、定まっていない。",
      en: "In Poland “moro” also became an everyday word for any camouflage clothing. Its origin is unsettled: some trace it to an abbreviation for work and protective clothing, others to a cloth called “mora”.",
    },
    sources: [
      wikipedia("Wz._68_Moro"),
      camopedia("Poland"),
      {
        label: "Spider's Web: Moro, czyli legendarny kamuflaż polskiego wojska",
        url: "https://spidersweb.pl/2022/10/moro-kamuflaz-polskiego-wojska.html",
      },
    ],
  },
  abu: {
    summary: {
      ja: "米空軍が 2007 年に支給を始めた戦闘服 ABU の柄。2011 年までにウッドランドと 3 カラーデザートの戦闘服を置き換え、2021 年に OCP へ交代した。",
      en: "The pattern of the US Air Force's ABU uniform, issued from 2007. By 2011 it had replaced the woodland and desert uniforms, and it gave way to OCP in 2021.",
    },
    trivia: {
      ja: "2003 年の試作は、ベトナム戦争期のタイガーストライプにならった青と灰色の縞だった。試着した隊員の意見を受けて、縁をピクセル状に変え、UCP に近い落ち着いた色に改めた。",
      en: "The 2003 prototype had blue and gray stripes modeled on Vietnam-era tigerstripe. After wear tests, it was given pixel-like edges and muted colors close to UCP.",
    },
    sources: [wikipedia("Airman_Battle_Uniform"), camopedia("USA")],
  },
  soldier2000: {
    summary: {
      ja: "南アフリカ国防軍の迷彩。国内のさまざまな地形と季節で使えることを目指し、科学産業研究評議会 (CSIR) が開発した。1994 年に大規模な支給が始まった。",
      en: "The camouflage of the South African National Defence Force, developed by the CSIR research council to work across the country's varied terrain and seasons. Large-scale issue began in 1994.",
    },
    trivia: {
      ja: "それまでの制服は「ニュートリア」と呼ばれる茶色の無地で、この迷彩も茶を地色にしている。2022 年に発表された新しい作戦用の迷彩は、別の図案。",
      en: "It replaced a plain brown uniform known as “nutria”, and keeps brown as its base color. The new operational camouflage announced in 2022 is a different design.",
    },
    sources: [wikipedia("Soldier_2000"), camopedia("South_Africa")],
  },
  sumpfmuster43: {
    summary: {
      ja: "ドイツ国防軍が 1943 年から支給した迷彩。1931 年制定のスプリンター迷彩を元に、図形の縁へ網点を足してぼかし、色の比を緑が多くなるように逆転させた。",
      en: "Issued by the German Wehrmacht from 1943. It reworked the 1931 splinter pattern by adding a dithered border around the shapes and reversing the color ratio so that green dominates.",
    },
    trivia: {
      ja: "名前は「湿地の柄」の意味。緑が強いものや黄褐色が強いものがあるが、意図した変更ではなく、工場ごとの製造条件の違いとみられている。",
      en: "The name means “marsh pattern”. Some prints look greener and others more tan, which appears to reflect manufacturing conditions at individual factories rather than deliberate design.",
    },
    sources: [camopedia("Germany_(Third_Reich)"), wikipedia("Sumpftarnmuster")],
  },
  darah64: {
    summary: {
      ja: "インドネシア陸軍の特殊部隊 RPKAD（現在の Kopassus）が 1964 年に導入した迷彩。1980 年代半ばに使われなくなり、1990 年代に図案を少し変えて復活した。",
      en: "Introduced in 1964 by RPKAD, the Indonesian Army special forces now called Kopassus. It fell out of use in the mid-1980s and was revived in the 1990s with a slightly altered design.",
    },
    trivia: {
      ja: "名前はインドネシア語で「流れる血の迷彩」。Camopedia によれば、英国のデニソン・スモックを写すつもりが製造時の手違いで縦縞になったという。現行版は式典と訓練で着用される。",
      en: "The name is Indonesian for “flowing blood camouflage”. According to Camopedia it was meant to copy the British Denison smock, but a manufacturing error produced the vertical stripes. The current version is worn for ceremonies and training.",
    },
    sources: [camopedia("Indonesia")],
  },
  m98no: {
    summary: {
      ja: "ノルウェー軍が 1998 年頃に導入した標準迷彩。それまでの M/75 とよく似た図案で、配色が違う。",
      en: "The standard camouflage of the Norwegian Armed Forces, introduced around 1998. Its shapes closely follow the older M/75 pattern, in different colors.",
    },
    trivia: {
      ja: "同じ系統の砂漠用が 2003 年に登場した。2025 年からは新しい戦闘服の配備が始まり、M/98 は順次置き換えられる予定。",
      en: "A desert version followed in 2003. A new combat uniform began to arrive in 2025 and is due to replace M/98 over time.",
    },
    sources: [
      wikipedia("M98_camouflage_pattern"),
      camopedia("Norway"),
      {
        label: "Joint Forces News",
        url: "https://www.joint-forces.com/kit-camo/33505-norwegian-army-m98-pattern",
      },
    ],
  },
  leibermuster45: {
    summary: {
      ja: "第二次世界大戦中のドイツが最後に開発した迷彩。1945 年に、ごく限られた数だけが部隊へ支給された。赤外線による探知への対策も意図していたとされる。",
      en: "The last camouflage Germany developed during World War II, issued to units in very limited numbers in 1945. It is said to have been intended to counter infrared detection as well.",
    },
    trivia: {
      ja: "名前は、考案者とされるライバー兄弟に由来する。戦後は西ドイツとベルギーも採用を検討して一定数の制服を作ったが、どちらも全面的な採用には至らなかった。",
      en: "It is named after the Leiber brothers, who are credited with the design. After the war both West Germany and Belgium considered it and had uniforms made, but neither adopted it across its forces.",
    },
    sources: [wikipedia("Leibermuster"), camopedia("Germany_(Third_Reich)")],
  },
  jgsdf1: {
    summary: {
      ja: "陸上自衛隊の最初の迷彩服の柄。採用時期は資料により 1960 年代後半とも 1970 年代初めともされる。1990 年代に、斑点柄の 2 型へ替わった。",
      en: "The pattern of the Japan Ground Self-Defense Force's first camouflage uniform. Sources date its adoption to either the late 1960s or the early 1970s. The dotted Type 2 replaced it in the 1990s.",
    },
    trivia: {
      ja: "北海道に多い熊笹と赤土に溶け込む色とされ、「熊笹迷彩」の名で知られる。海外の収集家は、尖った形から「ファング (牙)」と呼ぶことがある。",
      en: "Its colors are said to suit the bamboo grass (kumazasa) and red soil of Hokkaido, and Japanese enthusiasts call it “kumazasa camo”. Collectors abroad sometimes call it “Fang”.",
    },
    sources: [
      {
        label: "Wikipedia (ja): 迷彩服1型",
        url: "https://ja.wikipedia.org/wiki/%E8%BF%B7%E5%BD%A9%E6%9C%8D1%E5%9E%8B",
      },
      {
        label: "ナナシノミコト: 陸上自衛隊 旧迷彩作業服",
        url: "https://nanashinomikoto.com/%e7%86%8a%e7%ac%b9%e6%9f%84%e3%81%a8%e5%86%b7%e6%88%a6%e6%9c%9f-%ef%bd%9e-%e9%99%b8%e4%b8%8a%e8%87%aa%e8%a1%9b%e9%9a%8a-%e6%97%a7%e8%bf%b7%e5%bd%a9%e4%bd%9c%e6%a5%ad%e6%9c%8d-%e3%83%8e%e3%83%bc",
      },
      {
        label: "Wikipedia (ja): 迷彩服2型",
        url: "https://ja.wikipedia.org/wiki/%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B",
      },
      camopedia("Japan"),
    ],
  },
  jigsaw56: {
    summary: {
      ja: "ベルギー軍が 1956 年に採用した迷彩の、最初の版。当初は主に空挺コマンド部隊が使い、のちに柄を変えながらベルギー軍全体へ広まった。",
      en: "The first version of the camouflage adopted by the Belgian military in 1956. Paracommandos were its main users at first; it later spread across the Belgian forces in several revised versions.",
    },
    trivia: {
      ja: "「ジグソー」は通称。改版を重ねて 60 年以上使われ、2022 年からマルチカムへの置き換えが始まった。",
      en: "“Jigsaw” is a nickname. Revised several times, the family stayed in use for more than 60 years before MultiCam began to replace it in 2022.",
    },
    sources: [wikipedia("Jigsaw_camouflage")],
  },
  flachentarn58: {
    summary: {
      ja: "東ドイツの国家人民軍と内務省が 1950 年代後半から使った迷彩。採用年は 1956 年とする資料と 1958 年とする資料がある。1965 年からシュトリヒタルンへ置き換えられ、生地の生産は 1967 年に終わった。",
      en: "Used by East Germany’s National People’s Army and Interior Ministry from the late 1950s. Sources give either 1956 or 1958 as the year of adoption. Strichtarn began to replace it in 1965, and production of the fabric ended in 1967.",
    },
    trivia: {
      ja: "兵士の間では「ブルーメンタルン（花の迷彩）」、ほかに「ジャガイモ柄」とも呼ばれた。第二次大戦期の武装親衛隊の「オークの葉」柄を下敷きにしたとされる。",
      en: "Soldiers called it “Blumentarn” (flower camouflage), and it is also known as the “potato pattern”. It is said to derive from the Waffen-SS “oak leaf” pattern of World War II.",
    },
    sources: [
      { label: "Wikipedia (de): Flecktarn", url: "https://de.wikipedia.org/wiki/Flecktarn" },
      { label: "Wikipedia (de): Splittertarn", url: "https://de.wikipedia.org/wiki/Splittertarn" },
      wikipedia("List_of_military_clothing_camouflage_patterns"),
    ],
  },
  vsr93: {
    summary: {
      ja: "ロシア軍が 1990 年代に広く使った 3 色迷彩。1991 年ごろに空挺軍などから配備が始まり、1994 年までに地上部隊の多くへ行き渡ったとされる。",
      en: "A three-color camouflage worn widely by the Russian armed forces in the 1990s. It is said to have reached units such as the Airborne Forces around 1991 and most ground units by 1994.",
    },
    trivia: {
      ja: "「VSR-93」は制式名ではなく、研究書から広まった呼び名とされる。ロシアでは縦向きの模様から「ヴェルチカルカ（縦柄）」とも呼ばれ、1998 年に模様が横向きのフローラが導入されて姿を消していった。",
      en: "“VSR-93” is reportedly not an official name but one popularized by a reference book. Russians also called it “vertikalka” for its vertical shapes. It declined after Flora, whose shapes run horizontally, arrived in 1998.",
    },
    sources: [
      camopedia("Russia"),
      {
        label: "Wikipedia (ru): Флора (камуфляж)",
        url: "https://ru.wikipedia.org/wiki/Флора_(камуфляж)",
      },
    ],
  },
  nfp_green: {
    summary: {
      ja: "オランダ応用科学研究機構（TNO）と国防省が共同で開発した迷彩。それまで軍が使っていた複数の迷彩を置き換えるために作られ、グリーンはヨーロッパの森林と市街地を想定する。",
      en: "Developed by the research organisation TNO and the Dutch Ministry of Defence to replace the various patterns the Dutch military had been using. The green version is meant for woods and urban areas in Europe.",
    },
    trivia: {
      ja: "NFP は「Netherlands Fractal Pattern」の略。さまざまな土地の背景写真をもとに設計され、開発には 10 年以上かかった。他国の迷彩と見分けがつくことも、選定の条件だった。",
      en: "NFP stands for “Netherlands Fractal Pattern”. It was designed from photographs of many kinds of terrain and took more than ten years to develop. Being distinct from other countries' patterns was one of the selection criteria.",
    },
    sources: [wikipedia("Netherlands_Fractal_Pattern")],
  },
  nfp_navy: {
    summary: {
      ja: "NFP のうち、艦艇で働く要員のための配色。ベルギー海軍も 2021 年からオランダの被服計画に加わり、同じ迷彩を採用した。",
      en: "The NFP color scheme for personnel serving aboard ships. The Belgian Navy joined the Dutch clothing project in 2021 and adopted the same pattern.",
    },
    trivia: {
      ja: "オランダ国防省が公開した見本を重ねると、斑の形と位置はグリーンとほぼ一致し、違うのは色だけ。グリーンでは目立たない灰茶の小斑が、こちらでは明るいグレーベージュになっている。",
      en: "In the swatches published by the Dutch Ministry of Defence, the specks line up almost exactly with the green version; only the colors differ. The grey-brown specks that barely show in green become a light grey-beige here.",
    },
    sources: [
      wikipedia("Netherlands_Fractal_Pattern"),
      {
        label: "Wikimedia Commons",
        url: "https://commons.wikimedia.org/wiki/File:M19_NFP_Blue_-_Dutch_pattern.jpg",
      },
    ],
  },
  flora98: {
    summary: {
      ja: "ロシア軍が 1998 年ごろに導入し、EMR に替わるまで標準としていた迷彩。軍のほか内務省でも使われた。",
      en: "Introduced around 1998 as the standard camouflage of the Russian Armed Forces, and also used by the Interior Ministry, until EMR replaced it.",
    },
    trivia: {
      ja: "縞に見える柄から「アルブース（スイカ）」と呼ばれる。「VSR-98」とも呼ばれるが、公式の名称ではないとされる。",
      en: "Its stripe-like look earned it the nickname “Arbuz” (watermelon). It is also called “VSR-98”, though that is said not to be an official designation.",
    },
    sources: [
      camopedia("Russia"),
      wikipedia("Flora_camouflage"),
      {
        label: "Wikipedia (ru): Флора (камуфляж)",
        url: "https://ru.wikipedia.org/wiki/%D0%A4%D0%BB%D0%BE%D1%80%D0%B0_(%D0%BA%D0%B0%D0%BC%D1%83%D1%84%D0%BB%D1%8F%D0%B6)",
      },
    ],
  },
  ttsko84: {
    summary: {
      ja: "ソ連が 1980 年代前半の装備の近代化で導入した 3 色の柄。Camopedia は正式な生産の開始を 1984 年とするが、採用を 1981 年や 1983 年とする資料もある。初期には海軍歩兵、空挺部隊、特殊部隊（スペツナズ）の服に使われた。",
      en: "A three-color pattern introduced by the Soviet Union as it modernized its equipment in the early 1980s. Camopedia gives 1984 as the first year of official production, while other sources date its adoption to 1981 or 1983. Early issue went to naval infantry, airborne and spetsnaz troops.",
    },
    trivia: {
      ja: "TTsKO は「三色迷彩服」にあたるロシア語の略で、本来は柄ではなく服の名前。柄の正式名は見つかっておらず、開発計画の名とされる「ブタン」のほか、「バルヴィハ」、ウクライナでの「ドゥボク」（小さな樫）などの通称で呼ばれる。ただし後の 2 つは、VSR-93 の通称とする資料もある。配色の違う布も多いが、意図した違いか、布地や染料のばらつきかは分かっていない。",
      en: "TTsKO abbreviates the Russian for “three-color camouflage clothing”, so it names the garment rather than the pattern. No official pattern name has been found; nicknames include Butan, reportedly the name of the development project, Barvikha, and Dubok (“little oak”) in Ukraine, though some sources apply the last two to VSR-93. Many color variations exist, but whether they were intended or came from differences in fabric and dye is unclear.",
    },
    sources: [
      camopedia("USSR"),
      {
        label: "MegaCamo: Soviet and Russian Camouflage Nomenclature",
        url: "https://megacamo.com/russian-camouflage-nomenclature/",
      },
    ],
  },
  bme: {
    summary: {
      ja: "フランス軍が 2022 年に発表した汎用迷彩。名称は「多環境迷彩」を意味する。森林用と砂漠用に分かれていた従来の 2 種類を 1 つに置き換えるもので、部隊への支給は 2024 年 12 月開始と報じられた。",
      en: "A general-purpose camouflage unveiled by the French military in 2022. The name means “multi-environment camouflage”. It replaces separate woodland and desert patterns, with issue to units reported to begin in December 2024.",
    },
    trivia: {
      ja: "自然物のような形に混じる三角形は、「スコルピオン」迷彩から着想を得たもの。色数は 6 色とされ、雪の多い地域向けの版も予定されていると報じられた。",
      en: "The triangles among its natural shapes were inspired by the “Scorpion” camouflage. It is described as a six-color design, and a version for snowy areas was reported to be planned.",
    },
    sources: [
      {
        label: "Forces Operations Blog (2024-11-22)",
        url: "https://www.forcesoperations.com/debut-de-deploiement-imminent-pour-le-bariolage-multi-environnement/",
      },
      {
        label: "Zone Militaire (2022-05-12)",
        url: "https://www.opex360.com/2022/05/12/larmee-de-terre-adopte-un-bariolage-passif-multi-environnement-pour-les-treillis-de-ses-soldats/",
      },
      {
        label: "Terre Mag (ministère des Armées)",
        url: "https://www.terremag.defense.gouv.fr/enquetes/tim-vous-explique/le-bariolage-multi-environnement-bientot-en-dotation-dans-larmee-de",
      },
    ],
  },
  m2015hu: {
    summary: {
      ja: "2015 年に設計され、2016 年からハンガリー国防軍に導入された 7 色迷彩。幅広い環境や季節で使えることを狙っている。",
      en: "A seven-color camouflage designed in 2015 and introduced into the Hungarian Defence Forces from 2016. It is meant to work across a wide range of terrain and seasons.",
    },
    trivia: {
      ja: "「HunCam」とも呼ばれる。開発ではマルチカムの配色が参考にされたとされるが、柄は複製ではないと評されている。",
      en: "It is also known as “HunCam”. MultiCam's colors are said to have informed its development, though a reviewer describes the pattern as influenced by MultiCam rather than a copy.",
    },
    sources: [
      wikipedia("Hungarian_camouflage_pattern_2015M"),
      {
        label: "Joint Forces News: Hungarian 2015M Camouflage Pattern",
        url: "https://www.joint-forces.com/kit-camo/68234-hungarian-2015m-camouflage-pattern",
      },
    ],
  },
  mkk38: {
    summary: {
      ja: "ソ連が 1938 年に導入し、最初に量産した迷彩服とされる MKK の柄。狙撃兵・工兵・空挺・偵察などの部隊が第二次世界大戦を通じて使った。",
      en: "The pattern of the MKK, introduced in 1938 and described as the first mass-produced Soviet camouflage uniform. Snipers, engineers, airborne and reconnaissance units used it through the Second World War.",
    },
    trivia: {
      ja: "MKK は服の名前で、柄は形から「アメーバ」と呼ばれる。配色は工場によって違い、季節向けの版もあったとみられる。これはカーキ地に赤褐色の版にあたる。登場の時期は資料で割れ、アメーバ形の柄自体は 1920 年代の迷彩服にもあったとする資料もある。",
      en: "MKK names the garment; the pattern is called “amoeba” for its shapes. Colors varied by factory, and evidence suggests seasonal versions as well; this is the red-brown on khaki version. Sources differ on its origin, and one traces amoeba shapes to camouflage robes of the 1920s.",
    },
    sources: [
      camopedia("USSR"),
      {
        label: "Istochnik: Camouflage Uniforms",
        url: "https://istochnik.us/camouflage-uniforms/",
      },
    ],
  },
  m89yu: {
    summary: {
      ja: "ユーゴスラビア人民軍 (JNA) の 5 色迷彩で、通称は「オークリーフ」（オークの葉）。1989 年に作られ、1990 年に支給が始まった。連邦の解体後もセルビア側の部隊が 2003 年ごろまで使った。",
      en: "A five-color pattern of the Yugoslav People's Army (JNA), nicknamed “oak leaf”. It was designed in 1989 and first issued in 1990. After the federation broke up, Serbian forces kept using it until around 2003.",
    },
    trivia: {
      ja: "1993 年に採用された M93 は新しい型の野戦服で、柄は M89 と同じ版で刷られている。軍用のほかに、内務省 (MUP) の特別警察が着た青い配色もあった。",
      en: "The M93, adopted in 1993, was a new series of field uniforms printed from the same screens as the M89. There was also a blue version, worn by the Interior Ministry (MUP) special police.",
    },
    sources: [
      camopedia("Yugoslavia"),
      camopedia("Serbia"),
      {
        label: "Joint Forces News: Serbian M-MDU-10 Camo",
        url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
      },
    ],
  },
  mmdu02: {
    summary: {
      ja: "セルビアで 2001 年ごろに登場した、M89「オークリーフ」の配色替え。緑の 1 つが明るいタンに置き換わった。第 63 空挺旅団などが最初に使ったが、Camopedia は、最初の配色は製造費が高く、正式には採用されなかったとしている。",
      en: "A recoloring of the M89 “oak leaf” that appeared in Serbia around 2001, with one of the greens replaced by light tan. The 63rd Parachute Brigade was among its first users, but according to Camopedia the first color version was never officially adopted because it was expensive to produce.",
    },
    trivia: {
      ja: "名前は「2002 年型 迷彩柄 制服」にあたるセルビア語の略。後に配色を変えたものも作られ、2010 年にはこの柄を縮めてピクセル化した M-MDU-10 が登場した。",
      en: "The name abbreviates the Serbian for “Model 2002 camouflage design uniform”. A second color variation followed, and in 2010 the pattern was scaled down and pixelated to make M-MDU-10.",
    },
    sources: [
      camopedia("Serbia"),
      {
        label: "Joint Forces News: Serbian M-MDU-10 Camo",
        url: "https://www.joint-forces.com/kit-camo/28956-serbian-m-mdu-10-camo-unficyp",
      },
    ],
  },
  vz95: {
    summary: {
      ja: "チェコ軍が 1995 年から導入した野戦・勤務服「vz.95」の森林用の柄。Camopedia は、チェコスロバキア時代の 1985 年に設計された「リーフ」柄の配色違いとし、元の柄は米国の ERDL の影響を受けたとみている。チェコの軍事サイト Armádní noviny は、色だけでなく斑の形にも手が入ったとしている。",
      en: "The woodland pattern of the vz. 95 field and service uniform, which the Czech army began introducing in 1995. Camopedia describes it as a color variant of the “leaf” pattern designed in Czechoslovakia in 1985, itself influenced by the US ERDL. The Czech military site Armádní noviny says the shapes were revised as well as the colors.",
    },
    trivia: {
      ja: "茶とベージュの 2 色の砂漠版もある。Camopedia は茶の部分が元のリーフ柄の茶の形と一致するとし、Armádní noviny は英軍の砂漠迷彩を基にしたとしていて、由来は資料で割れる。森林版の色は 2007 年と 2013 年の規格で変わり、2013 年には濃緑が茶色寄りになった。このプリセットは初期（1995〜2007 年）の配色に合わせている。",
      en: "There is also a two-color desert version, and sources differ on its origin: Camopedia says its brown areas match those of the earlier leaf pattern, while Armádní noviny says it was based on the British desert camouflage. Standards issued in 2007 and 2013 changed the woodland colors, and the 2013 one shifted the dark green toward brown. This preset follows the early colors, used from 1995 to 2007.",
    },
    sources: [
      camopedia("Czech_Republic"),
      {
        label: "Armádní noviny: Maskovací vzor 95",
        url: "https://www.armadninoviny.cz/maskovaci-vzor-95.html",
      },
      {
        label: "Armádní noviny: Maskovací vzor 95 – vlastnosti",
        url: "https://www.armadninoviny.cz/maskovaci-vzor-95-vlastnosti-cast-2-.html",
      },
      {
        label: "Wikipedia (cs): Stejnokroj vzor 95",
        url: "https://cs.wikipedia.org/wiki/Stejnokroj_vzor_95",
      },
    ],
  },
  vz60: {
    summary: {
      ja: "チェコスロバキア軍が 1960 年に採用した柄。Camopedia は第 22 空挺旅団向けとし、チェコ軍の公式サイトも空挺兵の上着（1960〜1966 年）として紹介している。ほかの部隊でも使われたとする資料もある。",
      en: "A pattern adopted by the Czechoslovak army in 1960. Camopedia says it was issued to the 22nd Airborne Brigade, and the Czech army's website shows it on a paratrooper blouse dated 1960–1966. Other sources say more units wore it too.",
    },
    trivia: {
      ja: "mlok はサラマンダーのこと。鮮やかな配色から、収集家には「ピエロ柄（clown pattern）」とも呼ばれる。同じ「vz.60」の名には「針」（jehličí）と呼ばれる別の柄もあり、そちらが長く使われた。資料は 4 色とするが、布の写真では黄が 2 色に分かれるため、このプリセットは 5 色にしている。",
      en: "Mlok means salamander, and collectors also call it the “clown pattern” for its bright colors. The vz. 60 name covers another pattern too, known as jehličí (needles), which stayed in use far longer. Sources describe four colors, but photos of the fabric show two distinct yellows, so this preset uses five.",
    },
    sources: [
      camopedia("Czechoslovakia"),
      {
        label: "ČT24: Jehličí začalo maskovat armádu před 60 lety",
        url: "https://ct24.ceskatelevize.cz/clanek/domaci/jehlici-zacalo-maskovat-armadu-pred-60-lety-vydrzelo-i-po-revoluci-356663",
      },
      {
        label: "Armáda České republiky: Maskáče",
        url: "https://acr.mo.gov.cz/scripts/detail.php?id=44804&tmplid=512",
      },
      {
        label: "UniformEnjoyer: Czechoslovakian Vz 60 mlok",
        url: "https://www.deviantart.com/uniformenjoyer/art/Czechoslovakian-Vz-60-mlok-1077572924",
      },
    ],
  },
  m59es: {
    summary: {
      ja: "スペイン陸軍が 1959〜60 年に導入した迷彩。Camopedia は、空挺部隊、特殊作戦中隊（COE）、スペイン外人部隊が使い、1980 年代半ばから減ったとする。スペインの収集家の資料は、陸軍初の迷彩服とし、イフニ戦争（1957〜58）で装備の不足が明らかになった後の近代化の一つに挙げている。",
      en: "A camouflage introduced by the Spanish Army in 1959–60. According to Camopedia it was worn by paratroops, special operations companies (COE) and the Spanish Legion, and declined from the mid-1980s. A Spanish collector's site calls it the army's first camouflage uniform, part of the modernization that followed the equipment shortfalls exposed by the Ifni War (1957–58).",
    },
    trivia: {
      ja: "「ロコソ」は「岩の多い」という意味の通称で、収集家には「ブラウン・アメーバ」とも呼ばれる。スペインの収集家のサイト Gagomilitaria によると、最初の M-59 の服は両面で着られ、茶の多い面がロコソ、裏は緑の多い面だった。",
      en: "“Rocoso” (rocky) is a popular name; collectors also call it “brown amoeba”. The Spanish collector's site Gagomilitaria says the original M-59 uniform was reversible, with the brown-dominant rocoso side backed by a green-dominant one.",
    },
    sources: [
      camopedia("Spain"),
      {
        label: "Gagomilitaria: El camuflaje español",
        url: "https://gagomilitaria.blogspot.com/2015/12/el-camuflaje-espanol.html",
      },
    ],
  },
  xingkong21: {
    summary: {
      ja: "中国人民解放軍の「星空」迷彩のうち、21 式と呼ばれる版。07 式の後継にあたり、Camopedia によれば 2021 年に全軍での採用が公式に発表された。ここではジャングル（叢林）向けの配色を基にしている。",
      en: "The Type 21 version of the Chinese People's Liberation Army's “Starry Sky” (Xingkong) camouflage, successor to Type 07. According to Camopedia, its adoption for the entire PLA was officially announced in 2021. This preset follows the jungle colorway.",
    },
    trivia: {
      ja: "07 式と違い、軍種ごとの配色は無い。Camopedia はジャングル・ゴビ・砂漠・市街地の 4 配色を挙げ、色は環境で決まるとする。ほかに雪用の版もある。採用の年は資料で割れ、Wikipedia は 19 式と 21 式の服をまとめて「星空」と呼び、2019 年の採用としている。",
      en: "Unlike Type 07, there are no separate colors for each service branch. Camopedia lists four colorways chosen by environment: jungle, Gobi, desert and urban. There is also a snow version. Sources differ on the date: Wikipedia treats the Type 19 and Type 21 uniforms together as Xingkong and dates its adoption to 2019.",
    },
    sources: [camopedia("China"), wikipedia("Xingkong_(camouflage)")],
  },
  mitchell53: {
    summary: {
      ja: "米国で 1953 年に登場した両面柄の片面。海兵隊のシェルターハーフ（携帯テントの布）に使われ、1959 年には両面のヘルメットカバーにも採用された。",
      en: "One side of a reversible American pattern introduced in 1953. It was used for the Marine Corps shelter half, a piece of tent cloth, and from 1959 for a reversible helmet cover.",
    },
    trivia: {
      ja: "裏面は葉の形を描いた緑の柄で、「ワインリーフ」などと呼ばれる。Vietnam Gear は、葉の面を夏用、この茶色の雲の面を冬用と説明している。",
      en: "The other side carries a green leaf design known as “wine leaf”, among other names. Vietnam Gear describes the leaf side as the summer design and this brown cloud side as the winter one.",
    },
    sources: [
      camopedia("USA"),
      {
        label: "Vietnam Gear: Mitchell Pattern Helmet Cover",
        url: "https://www.vietnamgear.com/kit.aspx?kit=374",
      },
    ],
  },
  m2008tr: {
    summary: {
      ja: "トルコ軍が 2008 年に導入した迷彩で、「nano」とも呼ばれる。緑・カーキ・赤褐色の横長の塊が並ぶ乾燥地向けの配色で、2019 年ごろまで使われたとされる。",
      en: "A pattern introduced by the Turkish Armed Forces in 2008, also nicknamed “nano”. Its arid colorway combines horizontal shapes in green, khaki and reddish brown, and it is said to have been worn until about 2019.",
    },
    trivia: {
      ja: "報道では、TÜBİTAK（トルコ科学技術研究機構）が宇宙から 7 つの地域を撮影し、スイスの生地会社がその写真をもとに柄を起こしたという。TÜBİTAK の開発とだけ記す資料もある。",
      en: "According to press reports, TÜBİTAK, Turkey’s scientific research council, photographed seven regions from space and a Swiss textile company drew the pattern from those images. Some sources simply credit its development to TÜBİTAK.",
    },
    sources: [
      camopedia("Turkey"),
      {
        label: "Milliyet (2008): TSK'ya nano teknolojiyle üretilen yeni kamuflaj kıyafeti",
        url: "https://www.milliyet.com.tr/gundem/tskya-nano-teknoljiyle-uretilen-yeni-kamuflaj-kiyafeti-874870",
      },
      {
        label: "Hürriyet (2005): En şık bizim ordu olsun istedim",
        url: "https://www.hurriyet.com.tr/kelebek/en-sik-bizim-ordu-olsun-istedim-38771899",
      },
    ],
  },
  wavepat: {
    summary: {
      ja: "韓国海兵隊のデジタル迷彩。Camopedia は採用を 2010 年とする。2011 年 1 月の報道では、国防部の承認を受け、同年 9 月の新兵から着る予定とされた。",
      en: "The digital camouflage of the South Korean Marine Corps. Camopedia dates its adoption to 2010. A January 2011 news report said the defense ministry had approved it and recruits would wear it from that September.",
    },
    trivia: {
      ja: "柄は砂と波をかたどったとされる。実物には海兵隊の小さな紋章が混じるが、ここでは再現していない。",
      en: "The design is said to depict sand and waves. The real fabric hides small Marine Corps emblems, which are left out here.",
    },
    sources: [
      camopedia("South_Korea"),
      {
        label: "京郷新聞 (경향신문, 2011-01-09)",
        url: "https://www.khan.co.kr/article/201101092110075",
      },
    ],
  },
  m64pt: {
    summary: {
      ja: "ポルトガル軍がアフリカの植民地戦争（1961〜1974 年）の時期から使った迷彩。フランスのリザード迷彩を手本にしながら、縞の向きを横から縦に変えている。",
      en: "Used by Portuguese forces from the period of the African colonial wars (1961–1974). It draws on French lizard camouflage but turns the stripes from horizontal to vertical.",
    },
    trivia: {
      ja: "M1964 のほか、収集家の間では M1963 とも呼ばれる。縦にした理由がフランスとの区別だったのかは分かっていない。色は時期で違い、ここでは砂色の地の布に合わせた。",
      en: "Besides M1964, collectors often call it M1963. Whether the stripes were turned to set it apart from the French design is unknown. Colors varied between printings; this preset follows a cloth with a sand ground.",
    },
    sources: [camopedia("Portugal"), wikipedia("Lizard_(camouflage)")],
  },
  taz90: {
    summary: {
      ja: "スイス軍が 1993 年から支給した戦闘服の迷彩。赤の目立つ TAZ 83 に代わる標準の柄になった。",
      en: "Issued to the Swiss Armed Forces from 1993. It became the standard pattern in place of the strikingly red TAZ 83.",
    },
    trivia: {
      ja: "先代の柄をもとに、赤と白い斑点をなくして作られた。開発にはチューリッヒ工科大学も関わったとされる。",
      en: "It is based on its predecessor, minus the red and the white spots. ETH Zurich is said to have had a part in its creation.",
    },
    sources: [
      wikipedia("TAZ_90"),
      {
        label: "Team-PAK: Tarnmuster CH-Armee",
        url: "https://www.team-pak.ch/tarnmuster-ch-armee.html",
      },
    ],
  },
  taz07: {
    summary: {
      ja: "スイス軍が国外の乾燥地での任務のために作った、TAZ 90 の配色違い。登場は 2007〜2008 年ごろとされる。",
      en: "A recolored TAZ 90 made for Swiss missions abroad in arid terrain. It is dated to around 2007–2008.",
    },
    trivia: {
      ja: "TAZ 90 の 4 色がすべて置き換わっている。黒は赤茶に、茶はタンに、緑は淡い緑に、カーキは砂色になった。",
      en: "All four TAZ 90 colors were swapped: black for red-brown, brown for tan, green for pale green, and khaki for sand.",
    },
    sources: [
      {
        label: "kamouflage.net: Swiss desert camouflage",
        url: "https://web.archive.org/web/20140317232629/http://www.kamouflage.net/camouflage/00292.php",
      },
      wikipedia("TAZ_90"),
      camopedia("Switzerland"),
    ],
  },
  mut16: {
    summary: {
      ja: "TAZ 90 の後継としてスイス軍が 2022 年からの導入を計画した迷彩。森だけでなく市街地を含むさまざまな環境に向ける。",
      en: "Planned as the successor to the TAZ 90, with introduction from 2022. It is meant for varied settings, towns included, not only forest.",
    },
    trivia: {
      ja: "名前は「多環境迷彩 16」を意味するドイツ語の略。模様の形は TAZ 90 のままで、黒がなくなり、茶とベージュが中心になった。Camopedia によれば、支給は 2023 年に段階的に始まった。",
      en: "The name is short for the German for “multi-environment camouflage pattern 16”. The shapes stay those of the TAZ 90, but black is gone and browns and beige dominate. According to Camopedia, it began to be issued in phases in 2023.",
    },
    sources: [
      wikipedia("TAZ_90"),
      camopedia("Switzerland"),
      {
        label: "Team-PAK: Tarnmuster CH-Armee",
        url: "https://www.team-pak.ch/tarnmuster-ch-armee.html",
      },
    ],
  },
  dpdu: {
    summary: {
      ja: "オーストラリア軍がイラクなど乾燥地への派遣で使った、DPCU の砂漠用の配色。黄みの砂色の地に灰・藤色・赤茶の斑点を置くこの版は、2003 年に承認された。",
      en: "A desert version of the DPCU, worn by Australian forces deployed to Iraq and other arid regions. This color scheme, with grey, mauve and red-brown spots on yellowish sand, was approved in 2003.",
    },
    trivia: {
      ja: "これは 3 番目の版。2001 年頃の最初の版は急ごしらえで、図案の 3 分の 1 が欠けた 3 色だった。アフガニスタンの地形には色が明るすぎ、翌年に 5 色の版へ替わった。2010 年に引退した。",
      en: "This is the third version. The first, from about 2001, was rushed out in three colors with a third of the design missing. It proved too light for the terrain in Afghanistan and gave way to a five-color version a year later. The design was retired in 2010.",
    },
    sources: [camopedia("Australia"), wikipedia("Disruptive_Pattern_Camouflage_Uniform")],
  },
  cadpat_ar: {
    summary: {
      ja: "カナダ軍のデジタル迷彩 CADPAT の、砂漠やサバンナに向けた版。アフガニスタン派遣で支給が前倒しされ、2002 年に導入された。",
      en: "The version of Canada's CADPAT digital camouflage for desert and savannah. The deployment to Afghanistan sped up its issue, and it was introduced in 2002.",
    },
    trivia: {
      ja: "温帯林型の色違いに見えるが、布の写真を比べると模様の形も違う（このアプリの制作時の照合による）。2020 年代半ばから、温帯林型とともに多地形型 (MT) へ置き換えられている。",
      en: "It looks like a recolor of the temperate woodland version, but photos of the fabric show different shapes too (according to a comparison made for this app). Since the mid-2020s both have been giving way to the multi-terrain (MT) version.",
    },
    sources: [wikipedia("CADPAT"), camopedia("Canada")],
  },
  daguet: {
    summary: {
      ja: "フランス軍の砂漠迷彩。1989 年に採用されたとされる (1988 年や 1990 年頃とする資料もある)。通称は、湾岸戦争でのフランス軍の作戦名「ダゲ」から。",
      en: "France's desert camouflage, said to have been adopted in 1989 (other accounts give 1988 or about 1990). Its nickname comes from Operation Daguet, the French part of the Gulf War.",
    },
    trivia: {
      ja: "ヨーロッパの森林向けの CCE の砂漠版とされるが、色は 4 色から 3 色に減り、形は CCE より大きい。2024 年から新しい迷彩への置き換えが予定されていた。",
      en: "It is described as the desert variant of the woodland CCE, but with three colors instead of four and larger shapes. It was due to be replaced by a new pattern from 2024.",
    },
    sources: [
      wikipedia("Camouflage_Daguet"),
      {
        label: "Wikipédia: Bariolage zone désertique",
        url: "https://fr.wikipedia.org/wiki/Bariolage_zone_d%C3%A9sertique",
      },
      camopedia("France"),
    ],
  },
  wineleaf53: {
    summary: {
      ja: "米国で 1953 年に登場した両面柄の、葉を描いた緑の面。海兵隊のシェルターハーフ（携帯テントの布）に使われ、1959 年には両面のヘルメットカバーにも採用された。",
      en: "The green, leaf-printed side of a reversible American pattern introduced in 1953. It was used for the Marine Corps shelter half, a piece of tent cloth, and from 1959 for a reversible helmet cover.",
    },
    trivia: {
      ja: "裏面の茶色い雲の柄は「ミッチェル」と呼ばれる。ELMC のブログによると、この名は葉の面にも誤って使われることが多い。葉の面の通称は「ワインリーフ」や「バインリーフ」。",
      en: "The brown cloud design on the other side is known as “Mitchell”. According to the ELMC blog, that name is often applied to the leaf side by mistake. The leaf side is nicknamed “wine leaf” or “vine leaf”.",
    },
    sources: [
      camopedia("USA"),
      {
        label: "ELMC Blog: Marine Corps Camo",
        url: "https://blog.elmc.co/view-post/marine-corps-camo",
      },
      {
        label: "Vietnam Gear: Mitchell Pattern Helmet Cover",
        url: "https://www.vietnamgear.com/kit.aspx?kit=374",
      },
    ],
  },
  jmsdf_digital: {
    summary: {
      ja: "海上自衛隊が 2010 年代に導入した、作業服用の青系デジタル迷彩。Camopedia は青と紫の配色と説明している。",
      en: "A blue digital pattern for working uniforms, introduced by the Japan Maritime Self-Defense Force in the 2010s. Camopedia describes its colors as blue and purple.",
    },
    trivia: {
      ja: "海で姿を隠す効果はあまり期待されず、海上自衛官だと見分けやすくする意味が大きいと見られている。",
      en: "It is thought to do little to hide anyone at sea; making naval personnel easy to recognize is seen as its main role.",
    },
    sources: [
      camopedia("Japan"),
      {
        label: "WHITEORDER: 自衛隊の迷彩ガイド",
        url: "https://whiteorder.net/jsdf-camouflage-patterns-guide/",
      },
    ],
  },
  rmn_digital: {
    summary: {
      ja: "マレーシア海軍が 2016 年 8 月に披露したデジタル迷彩。灰茶とオフホワイトに青を散らした配色を使う。",
      en: "A digital pattern shown by the Royal Malaysian Navy in August 2016. It scatters blue over grey-brown and off-white.",
    },
    trivia: {
      ja: "2024 年 5 月には、暗い灰色を基調にした後継の迷彩が発表された。",
      en: "A successor based on darker greys was announced in May 2024.",
    },
    sources: [
      camopedia("Malaysia"),
      {
        label: "Royal Malaysian Navy (X, 2016-08-26)",
        url: "https://x.com/tldm_rasmi/status/769114030170439680",
      },
      {
        label: "Malaysian Defence",
        url: "https://www.malaysiandefence.com/new-operational-camo-for-rmn/",
      },
    ],
  },
  pcg_blue: {
    summary: {
      ja: "フィリピン沿岸警備隊が 2018 年に導入した青系のデジタル迷彩。2007 年から使っていた灰色の 6 色迷彩に代わった。",
      en: "A blue digital pattern introduced by the Philippine Coast Guard in 2018. It replaced a grey six-color pattern in use since 2007.",
    },
    trivia: {
      ja: "置き換えられた前の迷彩は、米軍の「チョコチップ」の柄を灰色にしたものだった。2020 年代初めには、より灰色に寄せた新型も現れた。",
      en: "The pattern it replaced was a grey take on the US “chocolate chip” design. A greyer version appeared in the early 2020s.",
    },
    sources: [camopedia("Philippines")],
  },
  dpnu: {
    summary: {
      ja: "オーストラリア海軍が 2008 年に採用した作業服の迷彩。陸軍の DPCU を灰色系にした配色で、北部の哨戒艇の乗員から支給が始まった。",
      en: "A working-uniform camouflage adopted by the Royal Australian Navy in 2008. It recolors the army’s DPCU in greys, and patrol boat crews in the north received it first.",
    },
    trivia: {
      ja: "上腕には反射テープが付く。海に落ちた乗員を見つけやすくするためのもの。2021 年秋からは、マルチカム系の後継迷彩 MMPU への置き換えが始まった。",
      en: "Reflective tape on the upper arms helps rescuers find a sailor who falls overboard. A MultiCam-style successor, MMPU, began replacing it in the fall of 2021.",
    },
    sources: [
      camopedia("Australia"),
      {
        label: "Australian National Maritime Museum",
        url: "https://collections.sea.museum/objects/160622/trousers-for-a-dpnu-disruptive-pattern-navy-uniform",
      },
      wikipedia("Disruptive_Pattern_Camouflage_Uniform"),
    ],
  },
  pla99_navy: {
    summary: {
      ja: "中国海軍が 1999 年頃に導入した青い迷彩。米軍の M81 ウッドランドの図案を基に、淡いラベンダーの地へ黒・濃い青・青灰を重ねる。",
      en: "A blue camouflage introduced by the Chinese navy around 1999. Based on the US M81 Woodland design, it puts black, dark blue and blue-grey on pale lavender.",
    },
    trivia: {
      ja: "2007 年に、ピクセル状の 07 式 海洋迷彩へ切り替わった。",
      en: "In 2007 it gave way to the pixelated Type 07 Ocean pattern.",
    },
    sources: [camopedia("China")],
  },
  k17_navy: {
    summary: {
      ja: "ベトナム人民軍が 2017 年に導入した K17 迷彩の海軍型。陸軍・海軍・沿岸警備隊・空軍などの配色があり、同じ原図を色違いで使う。",
      en: "The Navy version of K17, introduced by the Vietnam People’s Army in 2017. The Army, Navy, Coast Guard and Air Force versions share one design in different colors.",
    },
    trivia: {
      ja: "K17 は期待したほど評判も効果も良くなかったとされ、2019 年に、米軍の ERDL を下敷きにした新しい系列（後の K20）への切り替えが発表された。",
      en: "K17 is said to have been less popular and effective than hoped. In 2019 a new series loosely based on the US ERDL pattern, later named K20, was announced to replace it.",
    },
    sources: [camopedia("Vietnam")],
  },
  k17_coast: {
    summary: {
      ja: "ベトナム人民軍が 2017 年に導入した K17 迷彩の沿岸警備隊型。淡い水色・黒・青・灰の 4 色で、海軍型と同じ原図を使う。",
      en: "The Coast Guard version of K17, introduced by the Vietnam People’s Army in 2017. It combines pale blue, black, blue and grey, using the same design as the Navy version.",
    },
    trivia: {
      ja: "K17 には、国連平和維持活動の要員に支給された乾燥地向けの配色もある。",
      en: "K17 also has an arid color version, issued to personnel on United Nations peacekeeping missions.",
    },
    sources: [camopedia("Vietnam")],
  },
  k07_coast: {
    summary: {
      ja: "ベトナム人民軍が 2007 年に採用したウッドランド系の K07 を、青く色替えした迷彩。沿岸警備隊が採用し、海軍歩兵も着用した。",
      en: "A blue version of K07, the woodland-style pattern the Vietnam People’s Army adopted in 2007. The Coast Guard adopted it, and naval infantry wore it too.",
    },
    trivia: {
      ja: "元の K07 は全軍で使われ、明るい黄緑の地から「ライム・ウッドランド」とも呼ばれる。",
      en: "The original K07, worn by all branches, is sometimes nicknamed “lime woodland” after its lime green base.",
    },
    sources: [camopedia("Vietnam")],
  },
  pla_ripple: {
    summary: {
      ja: "中国海軍が 1990 年代初めに導入したとされる、青い横縞の迷彩。使われたのは数年だけだったと見られている。",
      en: "A blue, horizontally striped camouflage reportedly introduced by the Chinese navy in the early 1990s. It was probably used for only a few years.",
    },
    trivia: {
      ja: "中国海軍の青い迷彩はその後、ウッドランド系を経て、2007 年にピクセル状の 07 式へ移った。",
      en: "The Chinese navy’s blue camouflage later moved to woodland styles, and then to the pixelated Type 07 in 2007.",
    },
    sources: [camopedia("China")],
  },
  pla_oceanic90: {
    summary: {
      ja: "中国海軍が 1990 年代半ばに陸戦隊向けに導入した迷彩。当時の標準のウッドランド迷彩とほぼ同じ図案を、海向けの色に替えたもの。",
      en: "A camouflage introduced for Chinese marines in the mid-1990s. It uses essentially the same design as the standard woodland pattern of the time, recolored for the sea.",
    },
    trivia: {
      ja: "1999 年頃に、米軍の M81 を基にした別の青い迷彩へ置き換えられた。",
      en: "Around 1999 it was replaced by another blue camouflage, based on the US M81.",
    },
    sources: [camopedia("China")],
  },
  doreng_layar: {
    summary: {
      ja: "インドネシア海軍が 2011 年半ばに艦艇の乗員用として採用した迷彩。名称は「航海迷彩」を意味する。",
      en: "A camouflage adopted by the Indonesian Navy for ship crews in mid-2011. The name means “sailing camouflage”.",
    },
    trivia: {
      ja: "実物の柄には軍艦のシルエットが隠れている。このアプリでは再現せず、不揃いな横長の帯に置き換えた。",
      en: "The real pattern hides the silhouette of a warship. This app does not reproduce it and uses irregular bands instead.",
    },
    sources: [camopedia("Indonesia")],
  },
  mmpu: {
    summary: {
      ja: "オーストラリア海軍が DPNU の後継として 2021 年秋から支給した、マルチカム系の専用迷彩。2015 年の調査をきっかけに開発された。",
      en: "A MultiCam-style camouflage made for the Royal Australian Navy, issued from the fall of 2021 to replace DPNU. It grew out of a survey conducted in 2015.",
    },
    trivia: {
      ja: "オリーブグリーンに濃い青と灰を混ぜた配色で、生地には燃えにくい加工が施されている。",
      en: "It blends olive green with dark blue and greys, and the fabric is fire-retardant.",
    },
    sources: [camopedia("Australia")],
  },
  mm14_navy: {
    summary: {
      ja: "ウクライナ海軍が採用した青いピクセル迷彩。陸軍の MM-14 を青くしたものとされ、2017 年に初めて確認された。",
      en: "A blue pixel camouflage adopted by the Ukrainian Navy. It is described as a recolored version of the Army’s MM-14 and was first seen in 2017.",
    },
    trivia: {
      ja: "写真で見ると、最も暗い色の面積は陸軍の MM-14 よりかなり広い。Wikimedia Commons では「MM-16F」の名で分類されている。",
      en: "In photographs the darkest color covers far more area than in the Army’s MM-14. Wikimedia Commons files it under the name “MM-16F”.",
    },
    sources: [
      camopedia("Ukraine"),
      {
        label: "Wikimedia Commons: MM-16F",
        url: "https://commons.wikimedia.org/wiki/Category:MM-16F",
      },
    ],
  },
};

/** 関連する迷彩の組 (原型と派生、配色違い、置き換え、強い影響)。どちらの詳細画面にも互いを出すので片方向だけ書く */
const RELATED_PAIRS: [PresetKey, PresetKey][] = [
  ["erdl", "woodland"],
  ["erdl", "erdl_highland"],
  ["woodland", "cce"],
  ["dbdu", "dcu"],
  ["dbdu", "desert_night"],
  ["dcu", "marpat_desert"],
  ["desert_night", "berezka"],
  ["frogskin", "frogskin_beach"],
  ["dpm", "ddpm"],
  ["lizard", "cce"],
  ["lizard", "tigerstripe"],
  ["brushstroke", "marpat"],
  ["tigerstripe", "marpat"],
  ["cadpat", "marpat"],
  ["marpat", "marpat_desert"],
  ["marpat_desert", "aor1"],
  ["marpat", "aor2"],
  ["aor1", "aor2"],
  ["marpat", "ucp"],
  ["ucp", "nwu1"],
  ["nwu1", "aor2"],
  ["ucp", "ocp"],
  ["multicam", "ocp"],
  ["multicam", "ucp"],
  ["pla07", "pla07_ocean"],
  ["splinter", "strichtarn"],
  ["flachentarn58", "strichtarn"],
  ["flecktarn", "wuestentarn"],
  ["flecktarn", "m84"],
  ["flecktarn", "jgsdf2"],
  ["flecktarn", "tibetarn"],
  ["flecktarn", "arid_flecktarn"],
  ["multicam", "arid_flecktarn"],
  ["m84", "t99dk"],
  ["t99dk", "m01dk"],
  ["m84", "m01dk"],
  ["m84", "flectar_d"],
  ["m84", "schneetarn"],
  ["m84", "m84urban"],
  ["m05", "m05_snow"],
  ["pla07", "pla07_arid"],
  ["pla07", "pla07_woodland"],
  ["pla07", "pla07_urban"],
  ["pla07_ocean", "pla07_woodland"],
  ["pla07_ocean", "pla07_urban"],
  ["tibetarn", "pla07_arid"],
  ["emr", "emr_desert"],
  ["flora98", "emr"],
  ["flecktarn", "emr"],
  ["splinter", "m90"],
  ["multicam", "mtp"],
  ["dpm", "mtp"],
  ["ddpm", "mtp"],
  ["berezka", "ttsmkk44"],
  ["flecktarn", "platanenmuster"],
  ["wz93", "puma89"],
  ["tigerstripe", "abu"],
  ["ucp", "abu"],
  ["abu", "ocp"],
  ["splinter", "sumpfmuster43"],
  ["leibermuster45", "taz83"],
  ["jgsdf1", "jgsdf2"],
  ["vsr93", "emr"],
  ["vsr93", "flora98"],
  ["nfp_green", "nfp_navy"],
  ["berezka", "ttsko84"],
  ["cce", "bme"],
  ["m2015hu", "multicam"],
  ["mkk38", "ttsmkk44"],
  ["m89yu", "mmdu02"],
  ["mmdu02", "m10rs"],
  ["erdl", "vz95"],
  ["pla07", "xingkong21"],
  ["rok_granite", "wavepat"],
  ["lizard", "m64pt"],
  ["taz83", "taz90"],
  ["taz90", "taz07"],
  ["taz90", "mut16"],
  ["auscam", "dpdu"],
  ["cadpat", "cadpat_ar"],
  ["cce", "daguet"],
  ["mitchell53", "wineleaf53"],
  ["auscam", "dpnu"],
  ["woodland", "pla99_navy"],
  ["pla99_navy", "pla07_ocean"],
  ["jasdf_digital", "jmsdf_digital"],
  ["k17_navy", "k17_coast"],
  ["k07_coast", "k17_coast"],
  ["pla_ripple", "pla_oceanic90"],
  ["pla_oceanic90", "pla99_navy"],
  ["dpnu", "mmpu"],
  ["multicam", "mmpu"],
  ["mm14", "mm14_navy"],
];

export function relatedPresets(key: PresetKey): PresetKey[] {
  return RELATED_PAIRS.flatMap(([a, b]) => (a === key ? [b] : b === key ? [a] : []));
}
