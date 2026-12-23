# デプロイ運用ガイド

`main` にマージされた変更は GitHub Actions が自動で本番（`https://camo-generator.suemura.app`）へデプロイする。本書はその仕組み・初期設定・日常運用・障害時の対処をまとめる。方針の決定経緯は `docs/02-spec.md` §5。Workers Builds（Cloudflare 側の連携ビルド）はテスト失敗時のゲートを CI と一本化するため使わない。

## 1. 全体の流れ

```
PR 作成 ──► CI (ci.yml): check → test → build          ← 失敗すればマージ前に気づける
   │
   ▼ マージ
main push ─► Deploy (deploy.yml): check → test → build → wrangler deploy
                                                            │
                                                            ▼
                                   Cloudflare Workers (Static Assets) camo-generator
                                   custom domain: camo-generator.suemura.app
```

- **CI**（`.github/workflows/ci.yml`）: `pull_request`（main 向け）で `checkout` (fetch-depth: 0) → `check-private-refs.sh` → `pnpm check` → `pnpm test` → `pnpm build`。デプロイはしない
- **Deploy**（`.github/workflows/deploy.yml`）: `push` to `main` と `workflow_dispatch`。マージコミットは PR 時点と内容が異なりうるため、CI と同じ検証を再実行してから `cloudflare/wrangler-action` で `wrangler deploy` する
- Deploy は `concurrency: deploy-production` で直列化し、途中キャンセルはしない（`cancel-in-progress: false`）。連続マージ時は順番に実行される
- GitHub Environment `production` に URL を紐付けているので、Actions の実行画面からサイトへ直接飛べる
- ビルドに秘密情報は不要。Secrets はデプロイ用の Cloudflare 認証のみ

## 2. 初期設定（済。再構築時の手順）

### 2.1 Cloudflare API トークン

Cloudflare ダッシュボード → Manage Account → **Account API Tokens** → Create Token（カスタム）。権限は次の最小構成にする。

| スコープ | 権限（ダッシュボード表記） | 用途 |
|---------|--------------------------|------|
| Account（対象アカウントのみ） | **Workers Scripts / Write** | スクリプトと Static Assets のアップロード |
| Account（対象アカウントのみ） | **Account Settings / Read** | wrangler のアカウント解決 |
| Zone（`suemura.app` のみ） | **Workers ルート（Workers Routes）/ Write** | `wrangler.jsonc` の `routes`（custom domain）反映 |
| Zone（`suemura.app` のみ） | **DNS / Write** | custom domain の DNS レコード管理 |

- Zone 権限は「すべてのゾーン」でも動くが、`suemura.app` に限定する
- Account API Token（アカウント所有）なので User スコープの権限は付けられない。`wrangler deploy` 実行時に「Unable to get membership roles」と警告が出るが、デプロイには影響しない
- テンプレート「Edit Cloudflare Workers」でも動作するが、KV / R2 / D1 など不要な権限が付くため使わない
- 権限不足のときの症状は §4 を参照

### 2.2 GitHub Secrets

| 名前 | 値 |
|------|----|
| `CLOUDFLARE_API_TOKEN` | 上記トークン |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare アカウント ID（`npx wrangler whoami` で確認できる） |

```sh
gh secret set CLOUDFLARE_API_TOKEN          # 対話入力
gh secret set CLOUDFLARE_ACCOUNT_ID --body <account id>
```

トークンの権限を後から追加した場合、トークン値は変わらないので Secrets の再登録は不要。トークンをローテーション（Roll）した場合だけ `CLOUDFLARE_API_TOKEN` を更新する。

### 2.3 ブランチ保護（任意）

main の Branch protection で `ci` ジョブを required にすると、CI が落ちた PR をマージできなくなる。現状は未設定。

## 3. 日常運用

- **通常のリリース**: 対象 PR の明示的なマージ依頼と実行直前の承認を得てマージする。共通 `land` 手順は `.agents/skills/land/SKILL.md`。PR の `mergeCommit` SHA を取得し、`gh run list --workflow deploy.yml --commit <mergeCommit SHA>` で対応する Deploy を特定して成功を確認する。最新1件の成功だけで対象の反映完了と判断しない
- **手動で再デプロイ**（Secrets 変更後の確認、Cloudflare 側の障害復旧後など）:
  ```sh
  gh workflow run deploy.yml --ref main
  gh run list --workflow deploy.yml --event workflow_dispatch --branch main --json databaseId,headSha,status,url,createdAt
  gh run watch <対象runのdatabaseId> --exit-status
  ```
  dispatch した時刻と対象 main の SHA に一致する run を選ぶ。他のリリースと取り違えない。
- **ローカルから緊急デプロイ**: `pnpm deploy`（`wrangler login` 済み前提、ask 権限）。Actions が使えないときの退避手段であり、通常は使わない
- **反映確認**:
  ```sh
  npx wrangler deployments list        # 最新 Version ID が Actions ログの "Current Version ID" と一致するか
  curl -sI https://camo-generator.suemura.app | head -1
  ```
- **ロールバック**: `npx wrangler rollback`（直前の Version に戻す）または `npx wrangler versions list` で Version ID を選んで `npx wrangler rollback <version id>`。Static Assets も Version に含まれるので、コードと静的ファイルはまとめて戻る。恒久対応は revert PR を main にマージする

- **Service Worker を止める**: `vite.config.ts` の `pwa()` を `pwa({ enabled: false })` にする PR をマージする。利用者のキャッシュと登録を消す `sw.js` が配信され、次のアクセスから通常の Web ページに戻る。全利用者に届くまでこの状態で配信を続ける。`sw.js` を消す、導入した PR を revert する、`sw.js` が無い版へロールバックする、のどれでも止まらない（`sw.js` の URL が 200 の HTML になり、ブラウザが更新を拒んで古い版が残る）

- **Service Worker の導入確認**: DevTools → Application の Service workers が `activated`、Cache storage の `camo-app-<ビルド ID>` の件数が `pnpm build` の出力（`precache N files`）と一致すること。導入されずコンソールに `service worker: install failed` が出るときは、`sw.js` 側のコンソールの `precache mismatch: <パス>` が、配信内容がビルド出力と違うファイル（配信側の画像・JS 変換など）。既存の利用者はこれが直るまで古い版のまま更新されない

## 4. トラブルシューティング

### `Authentication error [code: 10000]`

wrangler が叩いた API パスで、どの権限が足りないか判別できる。

| 失敗した API パス | 足りない権限 |
|------------------|-------------|
| `/accounts/<id>/workers/services/camo-generator` | Account: Workers Scripts / Write |
| `/accounts/<id>` | Account: Account Settings / Read |
| `/zones/<zone id>/workers/routes` | Zone: Workers ルート / Write |
| `/zones/<zone id>/dns_records` | Zone: DNS / Write |

トークン単体で権限を確かめるには、ローカルで環境変数を渡して実行する:

```sh
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npx wrangler whoami
curl -s https://api.cloudflare.com/client/v4/accounts/<id>/workers/services/camo-generator \
  -H "Authorization: Bearer <token>" | head -c 300
```

ダッシュボードの日本語 UI では Workers Routes が「Workers ルート」と表示される。

### `Test timed out in 5000ms`

GitHub Actions のランナーはローカルの 2〜3 倍遅く、ノイズ系プリセット（woodland / aor1 / aor2）の継ぎ目テストが 5〜7 秒かかる。`vite.config.ts` の `testTimeout` を 60 秒にして対処済み。さらに重いテストを追加する場合は個別に `{ timeout }` を指定する（`tests/progress.test.ts` の `SLOW` を参照）。

### `Node.js 20 is deprecated` の警告

GitHub 側の runtime 非推奨。使用している action（`actions/checkout` / `actions/setup-node` / `pnpm/action-setup` / `cloudflare/wrangler-action`）のメジャーバージョンを上げる。

### Deploy が動かない

- `workflow_dispatch` は `deploy.yml` が **default ブランチ（main）に存在するときだけ** 実行できる。ブランチ上で編集中のワークフローは PR マージ後に試す
- `pnpm install --frozen-lockfile` が失敗する場合は `pnpm-lock.yaml` が `package.json` と不整合。ローカルで `pnpm install` してロックファイルをコミットする
