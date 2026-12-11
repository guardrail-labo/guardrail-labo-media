# GUARDRAIL LABO MEDIA

Guardrail Labo の実験・検証を、仕事でAIを使う人に向けた日本語の読み物として届けるメディアです。記事は `src/content/articles/` の Markdown が原稿です。Codex、Claude、Muse などで追記する際も同じ形式を使います。執筆手順は [AGENTS.md](AGENTS.md) にあります。

## デザイン確認

Cloudflare Pages は `.node-version` の Node.js でビルドします。

```sh
npm ci
npm run build
npm run db:local
npm run preview -- --ip 0.0.0.0 --port 3000
```

Cloudflare Pages のローカル環境で、記事と D1 に保存される実験リクエスト・相談を確認できます。編集時に自動再読み込みが必要なら `npm run dev` を使えます。フォームの送信には Pages のプレビューを使ってください。

## Cloudflare Pages の初回設定

1. Cloudflareで D1 データベース `experiment_requests` を作成し、D1 のコンソールで [マイグレーション](migrations/) の未適用の SQL を番号順に実行します。
2. **Workers & Pages → Create → Pages → Connect to Git** で `guardrail-labo/guardrail-labo-media` を選びます。本番ブランチは `main`、ビルドコマンドは `npm run build`、出力ディレクトリは `dist` です。
3. Pages プロジェクトの **Settings → Bindings** で、本番用の D1 バインディング名に `REQUESTS_DB`、データベースに `experiment_requests` を設定します。追加後に再デプロイします。`wrangler.local.jsonc` はローカル専用です。
4. トップ・記事・フォームを確認します。運営者は D1 の `experiment_requests` テーブルで、投稿本文（`question`）、返信用メールアドレス（`email`）、受付日時（`created_at`、UTC）を確認できます。

連携後は、`main` へのマージで本番を更新できます。本番以外のブランチでフォームの保存も確認する場合は、Pages のプレビュー環境に別の D1 データベースをバインドします。
