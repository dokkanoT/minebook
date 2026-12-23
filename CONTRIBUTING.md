# 開発ルール

## ブランチ

- main触らない

- feature/部品名
- db/内容（DB のマイグレーションや、画面と DB をつなぐ変更）
- fix/修正内容
- release/ver番号（main に出すバージョンをまとめる）
- test/テスト内容


## Pull Request

- CI成功必須
- vercelチェック必須
- 可能な限り他の人にレビューしてもらう
- 他の担当のファイルを変えたら、その担当にレビューしてもらう（担当は [src/app/README.md](src/app/README.md) のルート一覧）

## バージョンとタグ

- 番号は `v1.2.3` の形。どの数字を上げるかは、変更の内容で決める
  - 1 つ目：今までの使い方や DB が大きく変わるとき（`v2.0.0`）
  - 2 つ目：機能を足したとき（`v1.1.0`）
  - 3 つ目：不具合や見た目を直したとき（`v1.0.1`）
- `release/ver1.1.0` のようなブランチで `package.json` の `version` を同じ番号にし、main への Pull Request を作る
- タグは、マージした後の main に付ける。1 つのバージョンにつき 1 回だけ
- 一度 push したタグは、付け直したり消したりしない。間違えたら次の番号を付ける

```bash
git fetch origin
git tag -a v1.1.0 origin/main -m "v1.1.0"
git push origin v1.1.0
```

- タグを push すると、Docker イメージが GitHub の Packages に載る（[package.yml](.github/workflows/package.yml)）。`package.json` の番号がタグと違うときは失敗する

## 画面の実装

- `src/app/` の構成・担当・書き方は [src/app/README.md](src/app/README.md) に従う
