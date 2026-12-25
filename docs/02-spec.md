# 仕様

検証プロトタイプ（`prototype/index.html`）を Cloudflare にホストする Web アプリへ移行したときの仕様。
機能の仕分け（初期 / 今後 / 対象外）の結論を先頭に置き、以降は画面・データ・技術・デプロイ・デザインシステムを定める。

---

## 1. 機能の仕分け

### 1.1 初期リリース

| # | 機能 | 要点 |
|---|------|------|
| A1 | URL パーマリンク | 全生成状態を URL クエリに符号化。共有・再現・ブックマークの基盤 |
| A2 | Web Share | `navigator.share` で PNG と URL を共有（スマホ向け）。非対応環境は「リンクをコピー」 |
| A3 | 出力強化 | 縦横自由サイズ、WebP 追加。SVG はセルグリッド系のみ継続 |
| A4 | 実寸モード | DPI × 物理サイズ（mm / inch）から px を算出。PNG に pHYs チャンクを埋め込む |
| A5 | カラーパレットライブラリ | FS595 / RAL 等の規格名ベース。色味・用途・国の 3 軸タグ |
| A6 | シームレスタイリング | 生地印刷・3D テクスチャの前提。全手法でタイル境界を連続させる |
| A7 | 画像からパレット抽出 | 画像ドロップ → k-means → スロットへ流し込み |
| A8 | ライト / ダークテーマ | デザイントークンを CSS カスタムプロパティ化して切替 |

### 1.2 今後の開発予定

GitHub Issues が正本。実装済み / 未着手の状態はここに写さない。迷彩プリセットの拡充は親 Issue #21 のサブ Issue で進め、手順は `docs/04-add-preset.md`。

### 1.3 対象外

- ユーザーアカウント・クラウド保存（静的ホスティング方針と衝突。パーマリンクで代替）
- サーバーサイド生成・公開 API
- CMYK / TIFF 出力（ブラウザで色管理不能。RGB PNG + DPI で足りる）
- 実物迷彩の「完全複製」を謳う表示。MARPAT 等は商標のため、UI・文書では「〜風」「inspired by」表記で統一する（表記ルールとして仕様に含める）

---

## 2. 画面構成

### 2.1 方針: 1 画面構成

生成 → 調整 → 書き出し、が単一のワークフローであり、状態（パターン・シード・パレット…）を画面間で持ち回る必要がない。
**メイン 1 画面 + 補助 UI（ドロワー / モーダル）** とし、ルーティングは持たない。「クレジット・ライセンス」だけ独立ページ（`/about`）を用意する（同梱する派生データ・3D アセットのクレジット表示のため）。

### 2.2 レイアウト

**デスクトップ（≥ 1024px）**

```
┌─────────────────────────────────────────────────────────────┐
│ ヘッダー: ロゴ / 言語切替 / テーマ切替 / 共有 / About           │
├──────────────┬──────────────────────────────────────────────┤
│ コントロール  │  プレビュー                                    │
│ パネル       │  ┌────────────────────────────────────────┐   │
│ (固定幅      │  │                                        │   │
│  360px,      │  │        生成キャンバス                    │   │
│  縦スクロール)│  │                                        │   │
│              │  └────────────────────────────────────────┘   │
│              │  表示モード: [単一] [タイル 2×2] [3D]          │
│              │  ステータス: 出力 px / 実寸 / 生成時間           │
└──────────────┴──────────────────────────────────────────────┘
```

**モバイル（< 1024px）**

- プレビューを上部に固定（幅 100%、正方形〜出力比率）
- コントロールは下部シート。セクションをタブ化（パターン / 色 / 出力）
- 共有ボタンをシート上部の目立つ位置に置く（A2 の主用途がスマホ）

### 2.3 コントロールパネルのセクション

上から下へ「何を → どう見せる → どう出す」の順。

1. **パターン**
   - プリセット選択（ドロワー型ピッカー。4 軸タブで絞り込み: 「すべて」「用途別」「国別」「系統別」「年代別」。タグチップ + 検索で複合絞り込み。各プリセットに 256px サムネイル JPG を表示。選択中プリセットはカード 1 枚で表示し、その下に由来の要約（1〜2 文）と「詳しく」を出す。各カードの ⓘ から由来の説明画面（国・時期・目的、豆知識、出典、関連迷彩への移動）を開け、「この迷彩を使う」で選択できる。説明画面は一覧と入れ替わり、戻ると元のスクロール位置とフォーカスに復帰する。操作はタッチでも同じでホバーに依存しない。ドロワー開閉から選び直し可。名称は「〜風」表記）
   - シード（数値入力 + ランダム + 前後ステップ）
   - 模様スケール（スライダー 0.4〜10。×4 以上はドラッグ中は反映せず離した時に確定し、4 未満から跨ぐときは生成時間の確認モーダルを表示）
   - 「シームレス」トグル（A6。既定 ON。OFF で継ぎ目検証）
2. **パレット**
   - 色スロット（プリセットの色数分。クリックでカラーピッカー）
   - スロットごとに「ライブラリから選ぶ」ボタン → パレットライブラリドロワー（A5）
   - 「画像から抽出」ボタン / ドロップゾーン（A7）
   - 「既定色に戻す」
   - 布の質感: リップストップ（+ 格子の間隔）/ 織り目 / 褪色 / 汚し の強さ（§3.9）
3. **出力**
   - サイズ指定モード切替: **ピクセル** / **実寸**（A4）
     - ピクセル: 幅 × 高さ（px、比率ロックトグル、プリセット 512/1024/2048/4096）
     - 実寸: 幅 × 高さ（mm または inch）+ DPI（72/150/300/自由入力）+ 用紙プリセット（A4 / A3 / Letter / 生地幅 1100・1500mm）。算出 px を常時表示
   - 形式: PNG / JPG / WebP / SVG（SVG は非対応プリセットではボタン無効 + 理由をツールチップ）
   - 上限: 長辺 8192px。超過は警告して抑制
4. **共有**（ヘッダーにも同じ操作を置く）
   - 「リンクをコピー」（A1）
   - 「共有」（A2。`navigator.share` 対応時のみ表示）

### 2.4 `/about` ページ（独立ページ）

生成画面から切り離す理由: 法的表示のためにコントロールパネルを圧迫したくない。内容は次の 4 点。

1. **3D プレビューのアセットのクレジット**: 布地マップと背景写真（CC0）の出典。実物リファレンス画像はアプリに同梱しない（#22 で実物比較モードを廃止。開発時専用の `refs/` に置き、出典は README「クレジット」に記載）ため、アプリ側の表示義務は発生しない
2. **アルゴリズムの出典**: camogen（MIT）参照の明記、M81 ソースマップが米政府図案（パブリックドメイン）であること
3. **商標に関する注記**: MARPAT / MultiCam 等は各権利者の商標であり、本アプリは「〜風」の生成であって公式図案の複製ではない
4. **プライバシー**: 画像からのパレット抽出を含め、すべてブラウザ内で処理しサーバーへ送信しない

### 2.5 補助 UI

- **パレットライブラリ ドロワー**（右から）: 検索 + タグフィルタ（色味 / 用途 / 国）+ 色チップ一覧。チップクリックで対象スロットへ適用
- **画像からパレット抽出 モーダル**: 画像プレビュー、抽出色 k 個（k = スロット数）、スロットへの対応をドラッグで並べ替え、適用
- ~~実物比較モード~~: #22 で廃止。実物との比較は開発時に `node tools/render.mjs --compare`（`refs/` の画像と左右並べた PNG）で行う。権利上再配布できない参照画像も `refs/private/`（gitignore、push 防止 4 層）に置けば同じループで使える
- **タイル 2×2 モード**: 同じ出力を 2×2 に並べて表示。A6 の境界検証をユーザーにも開放する
- **3D モード**: three.js を選択時のみ動的 import。シームレスプレビューを CanvasTexture にして、ジャケット / ヘルメット / バックパック / 布 / 球のモデル（mm 単位シーン）に貼る。モデルは `tools/3d` で生成した GLB。布の UV は生地の実寸に対応し、縫い目で柄がずれるのは仕様どおり。背景は 3 種（スタジオ / 森 / 砂漠）を切り替えられる。スタジオはコードで描き、森と砂漠は CC0 の全周写真を `tools/3d/stages.mjs` で加工したもので、写真の地面を床に投影してモデルを置く。3D では形を変えずに輪郭の段差だけを整えて 2 倍に拡大する（高解像度で生成し直すと配置まで変わる柄があるため）。PNG 保存（長辺 2400px）、自動回転（操作で停止、`prefers-reduced-motion` で初期オフ）、視点リセットを持つ。実寸モード使用時は、模様の物理サイズからリピート数を算出して表示（ステータス欄は「柄 1 枚 W×H mm」）。px モードでは長辺 300mm を仮定。パレット変更は再生成せず CanvasTexture を再アップロード。WebGL 非対応時はフォールバック文言を表示

### 2.6 状態と URL（A1）

URL クエリが正本。状態変更は `history.replaceState` で即時反映（履歴は汚さない）。

| キー | 意味 | 例 |
|------|------|-----|
| `p` | プリセット ID | `m81` |
| `s` | シード（整数） | `1234` |
| `k` | 模様スケール | `1.2` |
| `c` | パレット（`#` 抜き hex をカンマ区切り。既定色なら省略） | `4a5a3b,6b5a3a,...` |
| `w`,`h` | 出力サイズ px | `2048`,`1024` |
| `u` | 単位。`px`（既定） / `mm` / `in` | `mm` |
| `d` | DPI（`u` が px 以外のとき） | `300` |
| `t` | シームレス。`0` で OFF（既定 ON なら省略） | `0` |
| `fx` | 布の質感。`r` リップストップ / `w` 織り目 / `f` 褪色 / `s` 汚し（各 0〜100）と `g` 格子の間隔（3〜20 mm、既定 6）を並べる。既定の項目は省略、全オフならキーごと省略 | `r40g8w30f20s10` |

- 不正値は既定値にフォールバックし、URL を正規化して書き戻す
- プリセット ID は将来も不変とする（過去に共有された URL を壊さない）。パレット ID 同様
- 表示モード（タイル / 3D）・3D モデル選択・3D 背景・テーマ・言語は URL に含めない。表示モード・3D モデルの `localStorage` 保持は未実装（別 Issue）。言語・テーマは `localStorage` に保存（初期判定順は `localStorage` → `navigator.languages` / `prefers-color-scheme`）

---

## 3. 機能仕様（初期リリース）

### 3.1 シームレスタイリング（A6）

- クイルト方式（M81 / AOR1 / AOR2 / CCE）: パッチ配置と領域成長シームをトーラス座標で行う（`x mod w`, `y mod h`）。多数決ミップマップ・フラグメント除去も周期境界で
- クラスタ成長（MARPAT / UCP）: 隣接参照をラップ。境界ディザ・スペックルの座標ハッシュは周期化した座標で引く
- 多層グラデーション（マルチカム系、`genLayered`）: 格子ノードの参照と勾配ノイズを周期化して張る。2 色の中間を表す index も周期境界で連続する
- 虫食い縞（wz.68 Moro、`genWorm`）: 縞の間隔でキャンバスを割り切った格子の上で、ノイズの畳み込みと補間を周期境界で行う
- 受け入れ基準: タイル 2×2 表示で境界が視認できない。`docs/01-tech-verification.md` の既知アーティファクトが再発しない
- `generate()` にオプション `{ tileable: boolean }` を追加。既定 `true`。形状 / 色分離は維持
- 出力の最小サイズは 512px とする（小キャンバスではパッチが数枚しか置かれず面積比が振れる）

### 3.2 実寸モードと pHYs（A4）

- px = round(mm / 25.4 × dpi)。inch は × dpi
- PNG 出力時、`canvas.toBlob` の結果に `pHYs` チャンク（pixels per metre = dpi / 0.0254、unit=1）を挿入する。IHDR 直後に挿入、CRC32 を計算。自前実装（〜60 行）。JPG / WebP は DPI メタデータを付けない（仕様上の制約として明記）
- UI には「Photoshop 等で開くと 300dpi の実寸として扱われます」の補足

### 3.3 パレットライブラリ（A5）

データは静的 JSON（`src/data/palette-library.json`）。1 エントリ:

```json
{
  "id": "fs34079",
  "name": "Dark Green",
  "std": "FS 595",
  "code": "34079",
  "hex": "#3a4a2f",
  "tags": { "hue": "green", "use": ["aircraft", "camo-m81"], "country": ["us"] },
  "note": "M81 ウッドランドの緑に相当"
}
```

- 名称・コードは公的規格（FS 595 / RAL / BS 381C / ソ連規格名 4BO 等）のみ。模型塗料の品番（TS-xx / C-xx）は `note` の参考情報に留め、商標名を主キーにしない
- 初期収録は 30〜50 色。カテゴリ軸: 色味（green / brown / tan / grey / blue / black / other）、用途（camo-*, tank, aircraft, ship）、国（us / ru / uk / de / jp / other）
- hex は規格の公称値または信頼できる換算値を採用し、`source` フィールドで出典を残す
- 収録数は 100 色以上（公的規格色 + 各プリセットの実測色）。出典は各エントリの `source`、収録方針は `docs/design/palette-library-sources.md`
- 迷彩プリセットを追加したら、その既定色もライブラリに登録する（公的規格の色番号が無い色は「〜 (実測)」エントリ、ある色は既存エントリに `camo-<key>` タグ）。手順は `docs/04-add-preset.md` §3

### 3.4 画像からパレット抽出（A7）

- 入力: ドロップまたはファイル選択（JPEG / PNG / WebP、長辺 512px に縮小してから処理）
- k-means（k = 現プリセットのスロット数、固定シードで決定的に）。Web Worker で実行し UI をブロックしない
- 結果は明度順に並べ、既定パレットの明度順に対応づけて初期割り当て。ユーザーがドラッグで入れ替え可能
- 画像はブラウザ外に送信しない（プライバシー表記）

### 3.5 共有（A1 / A2）

- リンクコピー: `navigator.clipboard.writeText(location.href)`。トースト表示
- Web Share: `navigator.canShare({ files })` が真なら PNG（現在の出力設定、ただし長辺 2048px 上限）と URL を `share()`。偽なら URL のみ、それも不可ならボタン非表示
- OGP: 動的 OGP 画像はサーバーが要るため初期は静的 1 枚。動的化は Workers で可能だが対象外

### 3.6 テーマ（A8）

- `data-theme="light" | "dark"` を `<html>` に付与。初期値は `prefers-color-scheme`、切替は `localStorage` に保存
- 生成キャンバス周辺（プレビュー背景）はテーマに追従させる。ただしキャンバス自体の色は当然テーマ非依存

### 3.7 言語（UI 国際化）

- UI 言語: 日本語 (`ja`) / 英語 (`en`) の 2 言語
- 初期判定順: `localStorage("lang")` → `navigator.languages[0]`（ja 系なら ja、他は en）
- 切替: ヘッダーと About ページ上部バーのトグルスイッチ（`LangSwitch`。JA / EN の 2 択ラジオグループ、選択側にサムがスライド）
- 保存: `localStorage("lang")`
- `<html lang>` 属性は描画前に設定
- URL クエリには含めない（テーマと同じ扱い。共有 URL は閲覧者の言語で表示）
- データ側ラベル（プリセット名・国・色・用途・年代等）は二言語同居 `{ ja, en }` 形式で定義し、UI は `pick(l10n)` で選ぶ
- Error 文言（エクスポート関連の技術エラー）は英語の技術用語に統一し、翻訳しない（UI 側 toast が包む）
- `src/core/camo.js` の色役割名（日本語）は `src/i18n/color-roles.ts` の対応表で英語化する。camo.js 自体は変更しない（新しい色役割名を追加したら対応表にも追加。欠落はテストが検出）

### 3.8 パフォーマンス目標

- 1024px 生成: 300ms 以内（現状同等）
- 4096px: 進捗表示付きで約 10 秒以内に完了（多段解像度）。生成は Web Worker で UI をブロックしない。プレビューは粗い結果を先に出す
- 初期表示: JS 総量 300KB gzip 以下を目標。`digsrc.js`（AOR 実物マップ、約 280KB）はプリセット選択時に動的 import。three.js（約 135KB gzip）は 3D モード選択時のみ動的ロード

### 3.9 布の質感

- 着色後の RGBA に重ねる後処理（`src/lib/fabric.ts`）。index は変えないので、パレットの変更や形状の決定性に影響しない
- 寸法は mm で定義する。px モードは 3D プレビューと同じく長辺 300mm とみなす。プレビューと書き出しは同じ布を違う画素数で写したものになる
- 糸や格子の 1 周期が数 px を下回る寸法では、モアレを避けるため徐々に薄くして消す。織り目か格子がプレビューにほとんど写らないときは、書き出しに写るかどうかを画面で案内する
- 格子・織り目・ノイズは画像の幅と高さを割り切る数に丸め、端を必ずつなげる（シームレス OFF でも同じ計算）。むらと汚れの配置はシードで決まる
- PNG / JPG / WebP・タイル・3D・共有画像に入る。SVG には入らず、オンのときは出力欄に表示する
- 書き出しは帯に分けて処理し、合間に描画と入力へ順番を譲る。全面の RGBA は確保しない

---

## 4. 技術選定

### 4.1 結論

| 項目 | 選定 | 理由 |
|------|------|------|
| フレームワーク | **React 19 + Vite 6 + TypeScript**（SPA） | サーバー処理が一切ない。Next.js の SSR / RSC / ルーティングは不要で、ビルド・デプロイの複雑さだけ増える。Vite は Worker・動的 import・SCSS を標準サポート |
| 状態管理 | `useReducer` + URL 同期フック | 状態は 1 画面分。URL が正本なのでストアより「URL ⇄ state」の 1 本道を作る方が単純。必要になれば Zustand |
| スタイル | **SCSS（`sass-embedded`）+ CSS Modules** | デザイントークンを SCSS map で持ち CSS カスタムプロパティを生成（§6）。Tailwind はトークンを二重管理することになるため不採用 |
| 生成コア | `prototype/camo.js` をそのまま `src/core/` へ移動、`.ts` 化は型定義（`.d.ts`）の追加のみ | 「browser / Node 共用、依存ゼロ」の制約を維持。render.mjs の検証ループも続ける |
| ルーティング | なし（`/about` のみ静的 2 ページ目 or モーダル） | 1 画面構成 |
| テスト | **Vitest** | 決定性テスト: 各プリセット × 固定シードで `index` マップのハッシュをスナップショット。タイリングの境界連続性テスト（左端列と右端列の隣接を検証）。UI は最小限 |
| Lint / Format | Biome | 1 ツールで完結 |
| パッケージ管理 | pnpm | 環境に導入済み（v10） |

### 4.2 ディレクトリ構成（案）

```
src/
  core/            camo.js, m81src.js, dcusrc.js, digsrc.js (依存ゼロ維持), camo.d.ts
  workers/         palette-extract.worker.ts, generate.worker.ts
  lib/             url-state.ts, png-phys.ts, share.ts, kmeans.ts, scene3d.ts, scene3d-stage.ts, preview3d-math.ts, webgl.ts
  components/      ControlPanel/, Preview/, Preview3D/, PaletteLibrary/, ExportPanel/ ...
  data/            palette-library.json, presets-meta.ts (サムネ・表記名), preset-stories.ts (由来の説明・関連迷彩)
  i18n/            types.ts, ja.ts, en.ts, t.ts, index.tsx, color-roles.ts (UI 国際化)
  styles/          tokens/ (§6), base/, ui.scss
  app/             App.tsx, About.tsx
tools/             render.mjs (検証ハーネス、prototype から移動), gen-tokens.mjs, gen-src.mjs, 3d/ (3D モデルの Blender 生成と背景写真の加工)
public/3d/         *.glb と {forest,desert}.{webp,hdr} (tools/3d 生成), fabric_normal.jpg, fabric_rough.jpg
.agents/skills/design-system/SKILL.md  UI デザイン規約の正本
AGENTS.md / .agents/                  共通規約・開発手順・役割
.claude/ / .codex/                    製品固有の設定と読込入口
docs/design/DESIGN.md                 トークンの素の値の原本
```

`prototype/` は生成コアをインライン展開する現役の検証環境として維持する。`node prototype/build.mjs` で再ビルドし、参照画像付きの `index.local.html` はローカル比較だけに使う。詳細は `docs/04-add-preset.md` §5。

---

## 5. Cloudflare ホスティング・デプロイ

### 5.1 結論: Workers（Static Assets）+ GitHub Actions からの `wrangler deploy`

- 生成は完全クライアントサイドなので静的配信で足りる
- Cloudflare は新規プロジェクトに **Workers + Static Assets** を推奨している。将来 OGP 動的生成などを足す場合も同じ Worker に関数を追加できる
- デプロイは GitHub Actions から `wrangler deploy` で行う（当初案は Workers Builds の Git 連携だったが、テスト失敗時にデプロイを止めるゲートを CI と一本化するため変更。フェーズ4で確定）
- Pages でも成立するが、新規に選ぶ理由はない

### 5.2 構成

`wrangler.jsonc`（案）:

```jsonc
{
  "name": "camo-generator",
  "compatibility_date": "2026-09-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application",
    "html_handling": "auto-trailing-slash"
  },
  "routes": [
    { "pattern": "camo-generator.suemura.app", "custom_domain": true }
  ]
}
```

- ビルドコマンド: `pnpm build`（Vite → `dist/`）
- キャッシュ: ハッシュ付きアセットは Vite 既定で immutable 扱い。`index.html` は no-cache（Static Assets の既定挙動）
- ヘッダー: `public/_headers` で `X-Content-Type-Options`, `Referrer-Policy`, CSP（`default-src 'self'`、`font-src 'self' data:`。インライン script 不可のためテーマ初期化は `public/theme.js`）
- Cloudflare の Web Analytics ビーコン自動注入は CSP で遮断される（プライバシー表記と整合）。コンソールエラーを消すなら Worker 設定で Web Analytics を無効化する
- カスタムドメイン: **`camo-generator.suemura.app`**（既存の `image-converter.suemura.app` と同じ命名）。`suemura.app` ゾーンは Cloudflare 管理下なので、`wrangler.jsonc` の `routes` に `custom_domain: true` で宣言すれば DNS レコードと証明書は自動発行される。ダッシュボード操作は不要
- 環境: `production`（main）のみ。PR プレビュー URL は持たない（必要になれば `wrangler versions upload` のプレビュー URL を検討）。ビルド時の環境変数は不要（秘密情報を持たない）

### 5.3 CI

- `.github/workflows/ci.yml`（`pull_request`）: `pnpm install --frozen-lockfile` → `pnpm check` → `pnpm test` → `pnpm build`
- `.github/workflows/deploy.yml`（`push` to `main` / `workflow_dispatch`）: 同じ検証を再実行してから `cloudflare/wrangler-action` で `wrangler deploy`。マージコミットが PR 時点と異なりうるため CI の結果は再利用しない。`concurrency` で直列化し途中キャンセルはしない
- Secrets: `CLOUDFLARE_API_TOKEN`（最小権限の Custom Token）/ `CLOUDFLARE_ACCOUNT_ID`。権限一覧・運用手順・障害対処は `docs/03-deploy.md`
- 決定性テストが落ちたら生成結果が変わったことを意味する。意図した変更なら目視確認のうえスナップショット更新（`docs/04-add-preset.md` §4）

---

## 6. デザインシステム

UI の見た目と規則の正本は `.agents/skills/design-system/SKILL.md`。ここには技術的な決定だけを置く。

### 6.1 無彩色の UI

UI は白・黒・グレーで作り、有彩色は迷彩と、成功・警告・エラーの表示だけに使う。背景や操作部に色相があると、隣の迷彩の色が違って見えるため。

### 6.2 トークン: SCSS map → CSS カスタムプロパティ

SCSS 変数だけではビルド時に値が消え、実行時のテーマ切替ができない。トークンは SCSS map で一元管理し、CSS カスタムプロパティとして出力して、コンポーネントは `var(--…)` だけを参照する。

- `docs/design/DESIGN.md` の frontmatter → `tools/gen-tokens.mjs` → `_primitives.scss`（生成物、手で編集しない）
- `_semantic.scss` が役割名を割り当てる（`$static` とライト / ダークの 2 map）。部分的な色変更は 1 行、テーマ追加は 1 エントリ
- `_emit.scss` が `:root` / `[data-theme="dark"]` に書き出す

### 6.3 フォント

Murecho の可変フォント 1 種（SIL OFL）を `@fontsource-variable/murecho` で自前配信する。CSP を `self` で閉じられ、閲覧者の IP を第三者に送らず、`/about` の「サーバーへ送信しない」表記と矛盾しない。日本語は文字範囲ごとに分割されており、画面に出る文字の分だけ読み込まれる。
