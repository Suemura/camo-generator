# Camo Generator

**日本語** | [English](README.en.md)

シード値から迷彩模様を生成する Web アプリです。ウッドランドやフレックターン、デジタル迷彩など、実在の迷彩を参考にした模様をブラウザだけで作成し、画像として書き出せます。

**▶ [アプリを開く](https://camo-generator.suemura.app)**（インストール・登録不要）

<p>
  <img src="public/thumbs/woodland.jpg" width="128" alt="ウッドランド風">
  <img src="public/thumbs/marpat.jpg" width="128" alt="デジタル・ウッドランド風">
  <img src="public/thumbs/tigerstripe.jpg" width="128" alt="タイガーストライプ風">
  <img src="public/thumbs/flecktarn.jpg" width="128" alt="フレックターン風">
  <img src="public/thumbs/splinter.jpg" width="128" alt="スプリンター風">
  <img src="public/thumbs/multicam.jpg" width="128" alt="マルチカム風">
</p>

## 特長

- **年代の棚から選べる**: 世界の迷彩を採用年代ごとに並べ、由来を読みながら選べます
- **再現できる**: 同じシードと設定からは常に同じ模様ができます。設定はすべて URL に含まれるため、リンクを送るだけで模様を共有できます
- **色を変えられる**: 模様の形を保ったまま配色を差し替えられます。FS 595 / RAL / BS 381C などの規格色を含むカラーライブラリと、手持ちの画像からの配色抽出に対応しています
- **布の質感を重ねられる**: リップストップの格子、綾織りの織り目、褪色、汚しを模様の上に重ねられます。形は変わらず、画面・3D・書き出した画像に同じ細かさで反映されます（SVG は対象外）
- **継ぎ目なく並べられる**: 生地の印刷や 3D テクスチャに使えるシームレスなタイルを生成できます
- **仕上がりを確認できる**: 一枚布・タイル・3D モデル（ジャケット / ヘルメット / バックパック / 布 / 球）でプレビューできます
- **用途に合わせて書き出せる**: PNG / JPG / WebP に対応し、サイズは px のほか、実寸（mm / inch）と DPI でも指定できます。MARPAT 風など、セル格子で構成される一部の模様は SVG でも書き出せます
- **画像を送信しない**: 生成・書き出し・配色抽出はすべてブラウザ内で行います

表示言語は日本語と英語、テーマはライトとダークを切り替えられます。

## 対応する迷彩

いずれも実物の特徴を参考にした「〜風」の模様で、公式図案の複製ではありません。

| 系統 | プリセット |
| --- | --- |
| ウッドランド系 | ウッドランド (M81) / ERDL（米国 lowland・highland） / ベジェタート（イタリア） / wz.93 パンテラ（ポーランド） / CCE（フランス） / オーストラリア DPCU (Auscam)・DPNU（海軍） / 99 式 海洋迷彩・海洋ウッドランド（中国海軍） / K17 海軍型・沿岸警備隊型、K07 沿岸警備隊型（ベトナム） / TAZ 83 アルペンフラージュ（スイス） / TAZ 90・MUT 16（スイス） / 陸自迷彩 2 型 / フロッグスキン（ジャングル面） / DPM（英国） / フレックターン（ドイツ） / M/84（デンマーク） / Flectar-D（ロシア） / M05 森林型（フィンランド） / テロ・ミメティコ（イタリア） / エルプセンタルン M57（オーストリア） / プラタナス迷彩 夏面（ドイツ 1937） / エルプセンムスター 44（ドイツ） / ソルジャー 2000（南アフリカ） / M/98（ノルウェー） / ライバームスター 45（ドイツ） / 陸自迷彩 1 型 / ジグソー m/56（ベルギー） / フレッヒェンタルン（東ドイツ） / VSR-93（ロシア） / NFP グリーン（オランダ） / フローラ（ロシア 1998） / TTsKO（ソ連 1984） / 2015M（ハンガリー） / M89 オークリーフ（ユーゴスラビア） / M-MDU-02（セルビア） / vz.95（チェコ） / vz.60 Mlok（チェコスロバキア） / M59 ロコソ（スペイン） / ミッチェル クラウド面・ワインリーフ（米海兵隊 1953） |
| デザート系 | 3 カラーデザート (DCU) / 6 カラーデザート (DBDU) / フロッグスキン（ビーチ面） / デザート DPM（英国） / ヴュステンターン（ドイツ） / Tibetarn（中国） / Arid フレックターン / M/01・T/99（デンマーク） / TAZ 07（スイス） / DPDU（オーストラリア） / ダゲ（フランス） |
| デジタル系 | MARPAT（ウッドランド・デザート） / AOR1 / AOR2 / UCP / CADPAT（温帯林・乾燥地、カナダ） / 07 式 通用迷彩・海洋迷彩・荒漠迷彩・林地迷彩・城市迷彩（中国） / EMR（標準・デザート、ロシア） / NWU Type I（米海軍） / MM-14（ウクライナ、陸軍・海軍） / ドレン・ラヤル（インドネシア海軍） / 花崗岩デジタル（韓国） / 空自デジタル迷彩・海自デジタル迷彩（日本） / マレーシア海軍デジタル迷彩 / フィリピン沿岸警備隊デジタル迷彩 / M-MDU-10（セルビア） / M2008 Nano（トルコ） / ABU（米空軍） / 21 式 星空迷彩（中国） / WAVEPAT（韓国海兵隊） |
| ストローク系 | タイガーストライプ / ローデシアン・ブラッシュストローク / リザード TAP47（フランス） / シュトリヒタルン（東ドイツ） / wz.68 Moro（ポーランド） / ロレン・ダラー・ムンガリル（インドネシア） / M1964 縦リザード（ポルトガル） / ブルーリップル（中国海軍） |
| 幾何 / 直線系 | スプリンター・ズンプフムスター 43（ドイツ） / M90（スウェーデン） / デザートナイト（米国） |
| その他 | マルチカム / OCP（スコーピオン W2、米国） / MTP（英国） / MMPU（オーストラリア海軍） / BME（フランス） / ベリョースカ KLMK（ソ連） / MKK アメーバ（ソ連 1938） / TTsMKK（ソ連 1944） / Schneetarn（スノー） / M/84 アーバン / M05 雪型（フィンランド） / wz.89 プーマ（ポーランド） / NFP ネイビー（オランダ海軍） |

## 生成の仕組み

迷彩ごとの特徴に合わせて、複数の生成手法を使い分けています。

| 手法 | 概要 | 代表例 |
| --- | --- | --- |
| パッチ合成（クイルト） | 図案の断片を、有機的な輪郭の継ぎ目でつなぎ合わせる | ウッドランド、DPM、タイガーストライプ、AOR1 / AOR2 |
| クラスタ成長 | 格子上で、色ごとの面積比を保ちながら塊を成長させる | MARPAT、CADPAT、UCP、EMR |
| 斑点配置 | 地色の上に、色ごとの斑点を刷り重ねる | フレックターン、フロッグスキン、M05、プラタナス迷彩、エルプセンムスター 44 |
| 幾何分割 | 平面を直線で囲まれた多角形に分割する | スプリンター、ズンプフムスター 43（縁の片側に網点） |
| 破片合成 | 歪ませた三角形メッシュを、折れた帯と大きな塊に束ねる | M90 |
| 鱗分割 | 間隔を場所ごとに変えた点から平面を鱗に分け、角を丸めて明るい網目で区切る | wz.89 プーマ |
| 雨線 | 細く短い縦線を列に沿って散らす | シュトリヒタルン |
| 虫食い縞 | 間隔のそろったノイズを縦に伸ばし、連結・分岐する短い縞にする | wz.68 Moro |
| 格子 + 欠落 | 均一な格子の一部を暗い斑で欠落させる | デザートナイト |
| 滴る版の重ね刷り | 縦にほつれた面を重ね、滴の垂れる黒い弧と光る粒を載せる | ライバームスター 45 |
| 多層グラデーション | 色が滑らかに移る地に、筆致状の図形を重ねる | マルチカム、OCP、MTP、BME、テロ・ミメティコ、ソルジャー 2000、陸自迷彩 1 型、フレッヒェンタルン、VSR-93、フローラ、TTsKO、2015M、MKK アメーバ、M89 オークリーフ、M-MDU-02、vz.95、vz.60 Mlok、M59 ロコソ、ミッチェル、ワインリーフ、M1964 縦リザード、TAZ 90（平塗り）、ジグソー m/56（平塗り + 片側の縁） |
| 蔓縞 | 縦に蛇行する数本の筋を重ね、枝分かれと穴のある縞を作る | ロレン・ダラー・ムンガリル |
| 小斑の競り合い | 丸い小斑ごとに全色を競わせ、小斑の集まりだけで大小の塊を作る | NFP グリーン・ネイビー、21 式 星空迷彩（正方形の小斑） |

手法の選び方や試行錯誤の記録は [生成手法の判断カタログ](docs/01-tech-verification.md) にまとめています。

## ローカルで動かす

Node.js 22 以上と pnpm 10 が必要です。

```bash
git clone https://github.com/Suemura/camo-generator.git
cd camo-generator
pnpm install --frozen-lockfile
pnpm dev
```

アプリを起動せずに生成アルゴリズムだけを試す場合は、[`prototype/index.html`](prototype/index.html) をダウンロードしてブラウザで開いてください。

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

## 商標

MARPAT、MultiCam などの名称は、それぞれの権利者の商標です。本プロジェクトは各権利者および各国の軍・政府機関とは関係ありません。

## クレジット

生成用の図案データのうち、次の 3 つは帰属表示が必要な画像を加工した派生データです。

- `src/core/jgsdf2src.js`（陸自迷彩 2 型）: [迷彩服2型の迷彩パターン.jpg](https://commons.wikimedia.org/wiki/File:%E8%BF%B7%E5%BD%A9%E6%9C%8D2%E5%9E%8B%E3%81%AE%E8%BF%B7%E5%BD%A9%E3%83%91%E3%82%BF%E3%83%BC%E3%83%B3.jpg)（Crescent moon 撮影、[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）を色数を減らして変換
- `src/core/dpmsrc.js`（DPM / デザート DPM）: [DPM Combat 95 Camouflage Material MOD 45149982.jpg](https://commons.wikimedia.org/wiki/File:DPM_Combat_95_Camouflage_Material_MOD_45149982.jpg)（Cpl Adrian Harlen RLC 撮影、UK MOD）を色数を減らして変換。Contains public sector information licensed under the Open Government Licence v1.0
- `src/core/taz83src.js`（TAZ 83）: [Alpenflage pants - front (14439007577).jpg](https://commons.wikimedia.org/wiki/File:Alpenflage_pants_-_front_%2814439007577%29.jpg)（Andrew Toskin 撮影、[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)）の布地をつなぎ合わせ、色数を減らして変換

次の図案データは、パブリックドメインまたは CC0 の素材に基づきます。

- `src/core/m81src.js`（ウッドランド / CCE）、`src/core/dcusrc.js`（DCU / DBDU）: 米国政府の図案（パブリックドメイン）
- `src/core/erdlsrc.js`（ERDL）: Wikimedia Commons のスウォッチ画像（Illegitimate Barrister 作成、パブリックドメイン）
- `src/core/vegetatosrc.js`（ベジェタート）: Wikimedia Commons の布写真「Vegetato deserto.jpg」（Menelicche 撮影、パブリックドメイン）
- `src/core/abusrc.js`（ABU）: Wikimedia Commons の布写真「[ABU camouflage.jpg](https://commons.wikimedia.org/wiki/File:ABU_camouflage.jpg)」（TravisAF 撮影、パブリックドメイン）
- `src/core/wz93src.js`（wz.93 パンテラ）: [米陸軍の写真 6904272](https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg)（Adrian Patoka 撮影、U.S. Army、パブリックドメイン）に写る制服の図案
- `src/core/auscamsrc.js`（オーストラリア DPCU）: [DPCU closeup, 2005.jpg](https://commons.wikimedia.org/wiki/File:DPCU_closeup,_2005.jpg)（Larry Edmond 撮影、U.S. Army、パブリックドメイン）
- `src/core/lizardsrc.js`（リザード TAP47）: [French Lizard Pattern Swatch from the 1950s.png](https://commons.wikimedia.org/wiki/File:French_Lizard_Pattern_Swatch_from_the_1950s.png)（CC0）

その他の素材と参考実装:

- 3D プレビューの布地: ambientCG「[Fabric 036](https://ambientcg.com/a/Fabric036)」（CC0、縮小して使用）
- 3D プレビューの背景: Poly Haven「[Forest Slope](https://polyhaven.com/a/forest_slope)」（Andreas Mischok）「[Goegap](https://polyhaven.com/a/goegap)」（Greg Zaal）（いずれも CC0、加工して使用）
- 3D 描画: [three.js](https://threejs.org/)（MIT）
- `prototype/experimental/` の一部: [camogen](https://github.com/glederrey/camogen)（MIT）のアルゴリズムを参考
- フォント: [Murecho](https://github.com/positype/Murecho-Project)、[Shippori Antique B1](https://github.com/fontdasu/ShipporiAntique)（SIL OFL 1.1）
