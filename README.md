# Camo Generator

**日本語** | [English](README.en.md)

シード値から迷彩模様を生成する Web アプリです。ウッドランドやフレックターン、デジタル迷彩など、実在の迷彩を参考にした模様をブラウザだけで作成し、画像として書き出せます。

**▶ [アプリを開く](https://camo-generator.suemura.app)**（インストール・登録不要）

<a href="https://camo-generator.suemura.app"><img src="docs/hero.webp" width="100%" alt="6 種類の迷彩の装備を着けたマネキンが、それぞれ同じ柄の布の前に並ぶ画像"></a>

## 特長

- **年代の棚から選べる**: 世界の迷彩を採用年代ごとに並べ、由来を読みながら選べます
- **再現できる**: 同じシードと設定からは常に同じ模様ができます。設定はすべて URL に含まれるため、リンクを送るだけで模様を共有できます
- **色を変えられる**: 模様の形を保ったまま配色を差し替えられます。FS 595 / RAL / BS 381C などの規格色を含むカラーライブラリと、手持ちの画像からの配色抽出に対応しています
- **布の質感を重ねられる**: リップストップ・綾織り・ヘリンボーン・帆布・ナイロン・ニット・キルティングの生地を選び、凹凸の強さ、褪色、汚しを模様の上に重ねられます。洗いざらし・擦り切れ・乾いた泥・雨・雪の使い込みも選べ、強さを調整できます。畳みじわ・もみじわのしわも選べ、深さを調整できます。形は変わらず、画面・3D・書き出した画像に同じ細かさで反映されます（SVG は対象外。3D の車両には生地・格子・織り目・しわを除いて重ねます）
- **継ぎ目なく並べられる**: 生地の印刷や 3D テクスチャに使えるシームレスなタイルを生成できます
- **仕上がりを確認できる**: 布を画面いっぱいに広げた「拡大」、1 枚を切らずに収めた「全体」、横×縦の枚数を指定して並べる「タイリング」、3D モデル（装備一式を着けたマネキン / 車両 / バックパック / ジャケット / ヘルメット / 布 / 球）でプレビューできます。全画面モードでは操作部を隠して見られます
- **用途に合わせて書き出せる**: PNG / JPG / WebP に対応し、サイズは px（壁紙向けの候補つき）のほか、実寸（mm / inch）と DPI でも指定できます。MARPAT 風など、セル格子で構成される一部の模様は SVG でも書き出せます。生地・使い込み・しわを選ぶと、絵柄・ノーマルマップ（OpenGL / DirectX）・ラフネスマップを同じ大きさの PNG で 3D・ゲーム用に保存できます
- **画像を送信しない**: 生成・書き出し・配色抽出はすべてブラウザ内で行います

表示言語は日本語と英語、テーマはライトとダークを切り替えられます。

## 対応する迷彩

いずれも実物の特徴を参考にした「〜風」の模様で、公式図案の複製ではありません。100 種類以上あり、全一覧はアプリの年代の棚で見られます。

| 系統 | 代表例 |
| --- | --- |
| ウッドランド系 | ウッドランド (M81) / ERDL（米国） / CCE（フランス） / DPM（英国） / フレックターン（ドイツ） / 陸自迷彩 2 型 / TAZ 90（スイス） |
| デザート系 | 3 カラーデザート (DCU) / 6 カラーデザート (DBDU) / デザート DPM（英国） / ヴュステンターン（ドイツ） / ダゲ（フランス） |
| デジタル系 | MARPAT / AOR1 / AOR2 / UCP / CADPAT（カナダ） / 07 式（中国） / EMR（ロシア） / 空自・海自デジタル迷彩（日本） |
| ストローク系 | タイガーストライプ / ローデシアン・ブラッシュストローク / リザード TAP47（フランス） / シュトリヒタルン（東ドイツ） |
| 幾何 / 直線系 | スプリンター（ドイツ） / M90（スウェーデン） / デザートナイト（米国） |
| その他 | マルチカム / OCP（米国） / MTP（英国） / ベリョースカ KLMK（ソ連） / Schneetarn（スノー） |

## 生成の仕組み

迷彩ごとの特徴に合わせて、複数の生成手法を使い分けています。

| 手法 | 概要 | 代表例 |
| --- | --- | --- |
| パッチ合成（クイルト） | 図案の断片を、有機的な輪郭の継ぎ目でつなぎ合わせる | ウッドランド、DPM、リザード、AOR1 / AOR2 |
| クラスタ成長 | 格子上で、色ごとの面積比を保ちながら塊を成長させる | MARPAT、CADPAT、UCP、EMR |
| 斑点配置 | 地色の上に、色ごとの斑点を刷り重ねる | フレックターン、フロッグスキン、M05、プラタナス迷彩、エルプセンムスター 44 |
| 幾何分割 | 平面を直線で囲まれた多角形に分割する | スプリンター、ズンプフムスター 43（縁の片側に網点） |
| 破片合成 | 歪ませた三角形メッシュを、折れた帯と大きな塊に束ねる | M90 |
| 鱗分割 | 間隔を場所ごとに変えた点から平面を鱗に分け、角を丸めて明るい網目で区切る | wz.89 プーマ |
| 豹の斑 | 画面を斑ごとの区画に分け、区画の形に合わせて途切れた輪や C 字を描く | ザイール レオパード |
| 雨線 | 細く短い縦線を列に沿って散らす | シュトリヒタルン |
| 虫食い縞 | 間隔のそろったノイズを縦に伸ばし、連結・分岐する短い縞にする | wz.68 Moro |
| 格子 + 欠落 | 均一な格子の一部を暗い斑で欠落させる | デザートナイト |
| 滴る版の重ね刷り | 縦にほつれた面を重ね、滴の垂れる黒い弧と光る粒を載せる | ライバームスター 45 |
| 多層グラデーション | 色が滑らかに移る地に、筆致状の図形を重ねる | マルチカム、OCP、MTP、BME、テロ・ミメティコ、ソルジャー 2000、陸自迷彩 1 型、フレッヒェンタルン、VSR-93、フローラ、TTsKO、2015M、MKK アメーバ、M89 オークリーフ、M-MDU-02、vz.95、vz.60 Mlok、M59 ロコソ、ミッチェル、ワインリーフ、M1964 縦リザード・TAZ 90・タイガーストライプ・ローデシアン・ブラッシュストローク（平塗り）、ジグソー m/56（平塗り + 片側の縁） |
| 蔓縞 | 縦に蛇行する数本の筋を重ね、枝分かれと穴のある縞を作る | ロレン・ダラー・ムンガリル |
| 枝分かれする帯 | 点の網目の上で道を選び、途切れずに枝分かれする帯を描く | Tundra |
| 葉の束 | 幅広の葉・刃・細線・点描を 1 株ごとに同じ向きへ束ね、角の尖った破片と重ね刷りする | 南アフリカ警察 2nd パターン |
| 小斑の競り合い | 丸い小斑ごとに全色を競わせ、小斑の集まりだけで大小の塊を作る | NFP グリーン・ネイビー、21 式 星空迷彩（正方形の小斑） |
| 重なる葉片 | 縁のぎざついた小片を大きい順に重ね、片ごとに濃淡の場から色を取る | A-TACS AU |
| 引き伸ばした網目 | 溶け合う地の上に、中心から外へ引き伸ばした六角の網目を群れごとに刷る | クリプテック・ハイランダー |
| 点で移り変わる色面 | 先に無地の色面を決め、境目からの距離で大きさと密度が変わる丸い点を、重ならないように両側へ散らす | プンクトムスター |
| 弾ける斑 | 数個の芯をつないだ斑を離して置き、縁を外へ向かう細かい粒に崩す | ドイツ連邦軍 Schneetarn |
| 直線の塗り分け | 横長の多角形を敷き詰めるか、面ごとに縞の向きと太さを変えて、機体や船体の塗装を作る | ローゼンジ、ダズル迷彩 |

手法の選び方や試行錯誤の記録は [生成手法の判断カタログ](docs/01-tech-verification.md) にまとめています。

## ローカルで動かす

Node.js 22 以上と pnpm 10 が必要です。

```bash
git clone https://github.com/Suemura/camo-generator.git
cd camo-generator
pnpm install --frozen-lockfile
pnpm dev
```

アプリを起動せずに生成アルゴリズムだけを試す場合は、`node prototype/build.mjs` で作られる `prototype/index.html` をブラウザで開いてください。

## 開発

React 19 + TypeScript + Vite の SPA です。生成コアの [`src/core/camo.js`](src/core/camo.js) は外部依存のない ES module で、ブラウザと Node.js の両方で動きます。

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | 開発サーバーを起動 |
| `pnpm check` | Biome による lint / format の検査 |
| `pnpm typecheck` | 型検査 |
| `pnpm test` | テスト（生成結果の決定性を含む） |
| `pnpm build` | 本番ビルド（`dist/`） |
| `node tools/render.mjs <出力先> <シード> [スケール]` | 全プリセットを PNG に書き出し |

| ディレクトリ | 内容 |
| --- | --- |
| `src/` | アプリ本体と生成コア |
| `tools/` | レンダリング・計測・素材生成のスクリプト（使い方は各ファイルの冒頭） |
| `tests/` | Vitest のテスト |
| `prototype/` | 生成アルゴリズムの検証用ページ |
| `docs/` | 設計・運用ドキュメント |

目的別のドキュメント:

- [アーキテクチャ](docs/architecture.md)
- [仕様](docs/02-spec.md)
- [迷彩プリセットの追加](docs/04-add-preset.md)
- [デプロイ](docs/03-deploy.md)
- [作業規約](AGENTS.md)と[コーディングエージェントの設定](docs/05-agent-workflow.md)

実物の参照画像は、権利上の理由からリポジトリに含めていません。画像がなくてもアプリの実行・生成・テストは可能です。開発で参照画像を使う場合は [`refs/README.md`](refs/README.md) に従い、コミットしないでください。

## 利用条件

アプリで作った画像は、個人・商用を問わず無料で使えます。クレジットは不要です。ただし、陸自迷彩 2 型・DPM・デザート DPM・TAZ 83 は、元の写真のライセンスにより、公開・配布するときに出典の表示が必要です。必要な表示は、書き出し欄からコピーできます。柄の名称や図案には、第三者の商標などの権利が残る場合があります。

この条件は作った画像についてのもので、このリポジトリのコードの利用許諾ではありません。

## 商標

MARPAT、MultiCam などの名称は、それぞれの権利者の商標です。本プロジェクトは各権利者および各国の軍・政府機関とは関係ありません。

## クレジット

生成用の図案データのうち、次の 3 つは帰属表示が必要な画像を加工した派生データです。

- `src/core/jgsdf2src.js`（陸自迷彩 2 型）: [迷彩服2型の迷彩パターン.jpg](https://commons.wikimedia.org/wiki/File:%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B%E3%81%AE%E8%BF%B7%E5%BD%A9%E3%83%91%E3%82%BF%E3%83%BC%E3%83%B3.jpg)（Crescent moon 撮影、[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）を色数を減らして変換
- `src/core/dpmsrc.js`（DPM / デザート DPM）: [DPM Combat 95 Camouflage Material MOD 45149982.jpg](https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg)（Cpl Adrian Harlen RLC 撮影、UK MOD）を色数を減らして変換。Contains public sector information licensed under the [Open Government Licence v1.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/)
- `src/core/taz83src.js`（TAZ 83）: [Alpenflage pants - front (14439007577).jpg](https://commons.wikimedia.org/wiki/File:Alpenflage_pants_-_front_%2814439007577%29.jpg)（Andrew Toskin 撮影、[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)）の布地をつなぎ合わせ、色数を減らして変換

次の図案データは、パブリックドメインまたは CC0 の素材に基づきます。

- `src/core/m81src.js`（ウッドランド / CCE）、`src/core/dcusrc.js`（DCU / DBDU）: 米国政府の図案（パブリックドメイン）
- `src/core/digsrc.js`（AOR1 / AOR2）: Wikimedia Commons のスウォッチ画像 [AOR-1](https://commons.wikimedia.org/wiki/File:Navy_Working_Uniform_%28NWU%29_Type_III_camouflage_pattern_swatch,_AOR-1.png) と [AOR-2](https://commons.wikimedia.org/wiki/File:NWU_Type_III_camouflage_pattern_swatch,_AOR-2.png)（U.S. Navy、パブリックドメイン）
- `src/core/erdlsrc.js`（ERDL）: Wikimedia Commons のスウォッチ画像（Illegitimate Barrister 作成、パブリックドメイン）
- `src/core/vegetatosrc.js`（ベジェタート）: Wikimedia Commons の布写真「Vegetato deserto.jpg」（Menelicche 撮影、パブリックドメイン）
- `src/core/abusrc.js`（ABU）: Wikimedia Commons の布写真「[ABU camouflage.jpg](https://commons.wikimedia.org/wiki/File:ABU_camouflage.jpg)」（TravisAF 撮影、パブリックドメイン）
- `src/core/wz93src.js`（wz.93 パンテラ）: [米陸軍の写真 6904272](https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg)（Adrian Patoka 撮影、U.S. Army、パブリックドメイン）に写る制服の図案
- `src/core/auscamsrc.js`（オーストラリア DPCU）: [DPCU closeup, 2005.jpg](https://commons.wikimedia.org/wiki/File:DPCU_closeup,_2005.jpg)（Larry Edmond 撮影、U.S. Army、パブリックドメイン）
- `src/core/lizardsrc.js`（リザード TAP47）: [French Lizard Pattern Swatch from the 1950s.png](https://commons.wikimedia.org/wiki/File:French_Lizard_Pattern_Swatch_from_the_1950s.png)（CC0）

その他の素材と参考実装:

- 3D プレビューの布地: ambientCG「[Fabric 036](https://ambientcg.com/a/Fabric036)」（CC0、縮小して使用）
- 3D プレビューの背景: Poly Haven「[Forest Slope](https://polyhaven.com/a/forest_slope)」（Andreas Mischok）「[Goegap](https://polyhaven.com/a/goegap)」（Greg Zaal）「[Horn-koppe Snow](https://polyhaven.com/a/horn-koppe_snow)」（Grzegorz Wronkowski）「[Thompson's Beach Overlook](https://polyhaven.com/a/thompsons_beach_overlook)」（Dario Barresi）（いずれも CC0、加工して使用）
- 3D 描画: [three.js](https://threejs.org/)（MIT）
- `prototype/experimental/` の一部: [camogen](https://github.com/glederrey/camogen)（MIT）のアルゴリズムを参考
- フォント: [Murecho](https://github.com/positype/Murecho-Project)、[Shippori Antique B1](https://github.com/fontdasu/ShipporiAntique)（SIL OFL 1.1）
