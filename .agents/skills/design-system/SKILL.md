---
name: design-system
description: camo-generator の UI デザイン規約。生地の端（耳）に刷られた文字と色の丸を元にした、無彩色で角の立った見た目。UI の追加・変更時に読む。
---

# デザイン規約: 耳（Selvage）

生地の端（耳）には、柄名と使った色の丸が刷られている。UI はこの耳であり、主役は布（生成した迷彩）。色を持つのは迷彩と、成功・警告・エラーの表示だけで、それ以外の UI は白・黒・グレーに徹する。

## 色

- UI は無彩色のみ。強調は色ではなく、塗りの反転（`--color-accent` の地に `--color-accent-fg`）、文字の太さ、下線、線の太さで示す。迷彩の色を正しく判断できるようにするためで、装飾のために例外を作らない。
- 有彩色は成功・警告・エラーの文字と通知だけに使う。
- 迷彩の色見本には必ず `--color-slot-border` の細い線を付ける（明暗どちらの地でも縁が分かる）。

## 形

- 角は丸めない（`--radius-sm/md/lg` は 0）。丸は色の丸（`--radius-full`）、読み込み表示と、棚の反物（`Shelf` の `.bolt` の `--radius-bolt`）だけに使う。
- 操作できる枠は `--border-control` の太い線、区切りは `--border-rule`、弱い区切りだけ 1px の `--color-border`。
- 影は布や画面の上に重なる層（ダイアログ・ドロワー・通知）だけに `--shadow-overlay` を使う。ぼかし・グラデーション・半透明の板で飾らない。例外は、背後の画面を暗くする幕、3D のスタジオ背景、帯の針穴（`Selvage` の `.pins`）、棚の反物の丸みと陰（`Shelf` の `.bolt`）。

## 文字

- 書体は Murecho。入口の棚の見出し・柄名・年代だけ `--font-headline`（Shippori Antique B1、太さは 400 のみ）を使う。階層は大きさと太さで作る（見出し 800–900、操作 700、本文 400）。
- Murecho には等幅数字がない（`tabular-nums` は効かない）。値が変わって隣の表示が動く場所では、数値の幅を確保する。
- 選択中の項目は、面で示すか（`.seg`）、太字 + 太い下線で示す。

## 記号

- アイコンは `src/components/Icon.tsx` の線画を使う。絵文字は OS ごとに見た目が変わるため使わない。
- アイコンだけのボタンには `aria-label` を付ける。

## 操作性

- WCAG 2.2 AA。文字は 4.5:1 以上、24px 以上の文字と操作の枠は 3:1 以上をライト / ダーク両方で満たす。
- タッチターゲットは `--touch-target`（44px）以上。フォーカスは `--focus-ring` を消さない。端が切れる領域（`overflow` を指定した要素）の中では `--focus-ring-inset` を使う。
- hover / focus-visible / active / disabled / 選択中 / 読み込み中 / エラーの状態を省かない。
- 動きは状態の変化を伝えるときだけ。`prefers-reduced-motion` では止める。

## 実装

- トークン名の正本は `src/styles/tokens/_semantic.scss`。コンポーネントは `var(--…)` だけを使い、色と余白の生値を書かない。素の値を変えるときは `docs/design/DESIGN.md` を変えて `pnpm tokens` を実行する。
- プレビュー周辺（キャンバスの枠・背景・色見本の枠）は無彩色を保つ。
- 柄の名前は「〜風」/ "inspired by" と表記する（MARPAT 等は商標）。複製とは書かない。英語のプリセット名は `"<Name>-inspired (<designation>)"` の形。どちらも `tests/presets-meta.test.ts` が検査する。
- 文言は短く具体的に書く。ボタンは押した結果が分かる動詞にする。
