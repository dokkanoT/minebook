# 開発ルール

## ブランチ

- main触らない

- feature/部品名
- db/内容（DB のマイグレーションや、画面と DB をつなぐ変更）
- fix/修正内容
- test/テスト内容


## Pull Request

- CI成功必須
- vercelチェック必須
- 可能な限り他の人にレビューしてもらう
- 他の担当のファイルを変えたら、その担当にレビューしてもらう（担当は [src/app/README.md](src/app/README.md) のルート一覧）

## 画面の実装

- `src/app/` の構成・担当・書き方は [src/app/README.md](src/app/README.md) に従う
