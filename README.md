# GUARDRAIL LABO MEDIA

Guardrail Labo の研究を、仕事でAIを使う人に届け、企業からの相談や問い合わせにつなげるメディアです。1本の記事で一つの問いを扱い、前半は非エンジニア向けの読み物、後半はエンジニア向けの技術解説にします。研究・成果報告・メディアの役割は[プロジェクトの全体方針](https://github.com/guardrail-labo/guardrail-lab-site/blob/main/README.md#プロジェクトの全体方針)で確認できます。

記事は `src/content/articles/` の Markdown が原稿です。Codex、Claude、Muse などで追記する際も同じ形式を使います。執筆手順は [AGENTS.md](AGENTS.md) にあります。次に扱う研究の問い、根拠となる公開資料、記事の状態は [連載の編集計画](docs/editorial-timeline.md) で確認できます。

## ページ構成

- `/` トップ（記事一覧の抜粋と相談・リクエストへの入口）
- `/articles/` 記事一覧（3カラム、連載の時系列順）
- `/articles/<slug>/` 記事（前半3〜5分は非エンジニア向け、後半はエンジニア向け技術編）
- `/training/` AI研修相談（内容・料金の説明＋相談フォーム）
- `/request/` 実験リクエスト（フォーム）
- `/contact/` お問い合わせ（フォーム）

フォーム送信は Cloudflare Pages Function（`functions/api/requests.js`）が受け取り、D1 の `experiment_requests` テーブルに種別（`kind`: `training` / `experiment` / `contact`）つきで保存します。

## デザイン確認

Cloudflare Pages は `.node-version` の Node.js でビルドします。

```sh
npm ci
npm run build
npm run db:local
npm run preview -- --ip 0.0.0.0 --port 3000
```

Cloudflare Pages のローカル環境で、記事と D1 に保存される投稿を確認できます。編集時に自動再読み込みが必要なら `npm run dev` を使えます。フォームの送信には Pages のプレビューを使ってください。

## Cloudflare Pages の初回設定

1. Cloudflareで D1 データベース `experiment_requests` を作成し、D1 のコンソールで [マイグレーション](migrations/) の未適用の SQL を番号順に実行します。
2. **Workers & Pages → Create → Pages → Connect to Git** で `guardrail-labo/guardrail-labo-media` を選びます。本番ブランチは `main`、ビルドコマンドは `npm run build`、出力ディレクトリは `dist` です。
3. Pages プロジェクトの **Settings → Bindings** で、本番用の D1 バインディング名に `REQUESTS_DB`、データベースに `experiment_requests` を設定します。追加後に再デプロイします。`wrangler.local.jsonc` はローカル専用です。
4. トップ・記事・フォームを確認します。運営者は D1 の `experiment_requests` テーブルで、種別（`kind`）、投稿本文（`question`）、返信用メールアドレス（`email`）、受付日時（`created_at`、UTC）を確認できます。

連携後は、`main` へのマージで本番を更新できます。本番以外のブランチでフォームの保存も確認する場合は、Pages のプレビュー環境に別の D1 データベースをバインドします。

## 投稿の通知（うずしおへのメール）

フォーム送信（AI研修相談／実験リクエスト／お問い合わせ）が入ったら、うずしおの Muse Mail（`uzushio@muse.ai`）宛に通知メールを送ります。運営者本人のメールには送りません。メール本文には種別・本文・返信用メールアドレス・受付日時（日本時間）が含まれ、うずしおが読んで運営者に伝え、返信の下書き等を用意します。

送信手段は Resend（`functions/api/requests.js` から HTTPS API で送信）です。D1への保存が正で、通知は補助です。メール送信が失敗しても送信者にはエラーを見せず、失敗はログ（Cloudflare Pages の Function ログ）に残ります。環境変数が未設定の間は通知をスキップして保存のみ行うので、設定前でもサイトは壊れません。

### 設定手順（運営者が行う）

1. [Resend](https://resend.com) に登録し、送信に使うドメインを追加する。表示される DNS レコード（SPF 用の TXT、DKIM 用の CNAME/TXT、必要に応じて MX）を、そのドメインの DNS（Cloudflare DNS 等）に追加してドメイン認証を完了させる。
   - 送信元ドメインは自分で管理しているドメインが必要です。`*.pages.dev` のドメインでは SPF/DKIM を設定できません。
   - 認証が終わるまでは、Resend のテスト用送信元では任意の宛先に送れない場合があります。
2. Resend で APIキーを発行する（送信権限のみのキーで十分です）。
3. Cloudflare Pages プロジェクトの **Settings → Variables and Secrets** で、Production 環境に以下を設定し、再デプロイする。
   - `RESEND_API_KEY`（Secret）：Resend のAPIキー
   - `NOTIFY_FROM`：認証済みドメインの送信元アドレス（例：`Guardrail Labo Media <notify@<認証済みドメイン>>`）
   - `NOTIFY_TO`（任意）：通知先。省略時は `uzushio@muse.ai`
4. サイトのフォームからテスト投稿をして、うずしおに通知メールが届くか確認する。届かない場合は Cloudflare Pages の Function ログと Resend の送信ログを確認する。

APIキーはコードやリポジトリに書かないでください。漏れた場合は Resend 側でキーを失効させ、新しいキーを発行して Cloudflare 側を差し替えてください。

### 補助：認証つき未通知取得エンドポイント

メール通知に加え、`functions/api/notifications.js` が未通知の投稿を返すエンドポイントも用意しています（メールが届かなかった場合の取りこぼし確認用）。

- `GET /api/notifications` … `request_notification_state.last_reported_id` より新しい投稿の一覧（JSON）
- `POST /api/notifications` … `{ "ack_id": <id> }` で「そのidまで通知済み」を記録

使う場合は、ランダムな長い文字列をトークンとして生成し、Cloudflare Pages の **Settings → Variables and Secrets** で Production 環境に Secret として `NOTIFICATION_TOKEN` を設定して再デプロイし、同じトークンをうずしおに安全な方法で渡してください（チャットに平文で貼らない）。トークンが未設定の場合、エンドポイントは常に 503 を返し、情報を出しません。
