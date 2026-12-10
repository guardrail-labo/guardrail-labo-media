# GUARDRAIL LABO MEDIA

日本語の非エンジニア向けメディアです。記事を追加するときは `src/content/articles/` に、URLに使う英小文字のファイル名で Markdown を1つ作ります。トップページと記事ページはビルド時に生成されます。既存記事を frontmatter の見本にしてください。

- Guardrail Labo の実験・検証か、Guardrail Lab の公開資料に基づいて書きます。`report` は読者が確認できる公開資料のURLです。非公開資料やデータを転載しません。
- 一つの問いを3〜5分で読める長さにします。たとえ話、実験条件、観察された結果を本文で区別し、実験の数字を一般性能として表現しません。
- カバー画像を `public/images/` に入れ、`image` と `imageAlt` を設定します。
- `npm run build` で記事を含むビルドを確認します。
