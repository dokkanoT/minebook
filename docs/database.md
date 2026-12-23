# DB 設計

Supabase（PostgreSQL）を使います。スキーマは `supabase/migrations/` のマイグレーションで管理し、ダッシュボードでは直接変更しません。

- 型は `pnpm db:types` で [src/types/database.ts](../src/types/database.ts) に生成します。コードからは `Tables<"books">` のように使います
- この資料は要点だけです。正確な定義はマイグレーションを見てください

## テーブルの関係

```mermaid
erDiagram
    users ||--o{ collection_items : "持つ"
    users ||--o{ shelves : "作る"
    users ||--o{ tags : "作る"
    books ||--o{ collection_items : "参照される"
    categories ||--o{ books : "分類する"
    shelves |o--o{ collection_items : "置かれる"
    collection_items ||--o{ collection_item_tags : ""
    tags ||--o{ collection_item_tags : ""
```

## テーブル

### books（書籍マスター）

全ユーザーで共有します。ブラウザからは書き込めず、サーバーが外部 API（openBD・楽天ブックス）から取った内容を secret key で登録します。

列名 | 型 | 説明
---|---|---
isbn | text | PK。ハイフンなしの ISBN-13（978 / 979 で始まる 13 桁）
title | text | 書名（必須）
author | text | 著者
publisher | text | 出版社
description | text | あらすじ
cover_url | text | 書影の URL
list_price | integer | 定価
category | text | カテゴリー（FK → categories.slug）。決められない本は null（画面では「未分類」）
rakuten_genre_id | text | 楽天ブックスのジャンル ID（カテゴリーを決めるのに使う）
review_average | numeric(3,2) | 楽天ブックスのレビュー平均（0〜5）。レビューが 0 件なら null
review_count | integer | 楽天ブックスのレビュー件数（0 以上）
published_date | date | 発売日（年月まで。日はいつも 1 日。年しか分からなければ 1 月 1 日）。openBD を優先し、なければ楽天ブックス。分からなければ null
published_date_precision | text | 発売日がどこまで分かっているか。`year`（年まで）か `month`（年月まで）。発売日が null なら null
created_at | timestamptz | 作成日時
updated_at | timestamptz | 更新日時（更新時にトリガーで自動更新）

### categories（カテゴリー）

本の分類です。絞り込みとランキングに使います。

列名 | 型 | 説明
---|---|---
slug | text | PK（`novel`・`comic` など英小文字）
name | text | 表示名
sort_order | integer | 表示順
created_at | timestamptz | 作成日時

登録済みの 12 件：小説・文学 / ライトノベル / 漫画 / 絵本・児童書 / ビジネス・経済 / パソコン・IT / 科学・技術・医学 / 人文・思想・社会 / 趣味・スポーツ・芸術 / 暮らし・健康・旅行 / 語学・学習・資格 / その他

### users（ユーザー）

Supabase Auth の `auth.users` に 1 対 1 で対応します。登録時にトリガーで自動作成されます。

列名 | 型 | 説明
---|---|---
id | uuid | PK（= auth.users.id。ユーザーを消すと一緒に消える）
display_name | text | 表示名（30 文字まで）。メール登録の名前、なければ Google の名前
avatar_url | text | アイコンの URL
created_at | timestamptz | 作成日時

### collection_items（コレクション）

ユーザーがスキャンして保存した本です。1 回のスキャンが 1 行になります。

列名 | 型 | 説明
---|---|---
id | uuid | PK
user_id | uuid | 持ち主（FK → users）
isbn | text | 本（FK → books）
store_price | integer | 店頭価格。お宝度は保存せず、この値と本の定価・レビュー・発売日から表示のたびに計算する（`calcTreasure`）
store_name | text | 店の名前。いまはアプリから使っていない
status | text | `purchased`（購入）/ `pending`（保留）/ `skip`（見送り）。未選択は null
shelf_id | uuid | 置いた本棚（FK → shelves）。本棚を消すと null（未配置）に戻る
shelf_position | text | 棚の中の並び順（fractional-indexing のキー）。shelf_id があるときだけ入る
shelf_row | smallint | 棚の何段目に置いたか（0〜5）。null なら画面が自動で並べる。棚から外すか別の棚へ移すと、トリガーで null に戻る
shelf_compartment | smallint | 段の左から何番目の区画か（0〜4）。shelf_row と両方入っているか、両方空
purchase_date | date | 購入日
notes | text | メモ
scanned_at | timestamptz | スキャン日時
created_at | timestamptz | 作成日時

### shelves（本棚）

列名 | 型 | 説明
---|---|---
id | uuid | PK
user_id | uuid | 持ち主（FK → users）
name | text | 本棚の名前（同じユーザーの中で重複不可）
color | text | 色。`slate` / `rose` / `amber` / `emerald` / `sky` / `violet`（既定は `slate`）
row_count | smallint | 段数（1〜6、既定は 1）
dividers | jsonb | 段ごとの仕切りの位置（棚の幅に対する %）。例：`[[30, 60], [], [50]]`。配列の長さは row_count と同じ、1 段に 4 本まで、左から順に並ぶ（`shelf_dividers_valid` で確かめる）
layout_version | integer | 段数・仕切り・本の区画を`save_shelf_layout` で保存するたびに 1 増える版番号
created_at | timestamptz | 作成日時

段数・仕切りと本の段・区画は、関数 `save_shelf_layout` でまとめて保存します（下の「DB の関数」）。

### tags（タグ）

列名 | 型 | 説明
---|---|---
id | uuid | PK
user_id | uuid | 持ち主（FK → users）
name | text | タグ名（同じユーザーの中で重複不可）
color | text | 表示色
created_at | timestamptz | 作成日時

### collection_item_tags（本とタグの多対多）

列名 | 型 | 説明
---|---|---
collection_item_id | uuid | FK → collection_items（PK の一部）
tag_id | uuid | FK → tags（PK の一部）
created_at | timestamptz | 作成日時

## DB の関数

### save_shelf_layout（本棚の形と本の場所をまとめて保存する）

仕切りの追加・削除や段数の変更をすると、ほかの本の区画の番号もまとめて変わります。棚の形と本の場所を別々に保存すると途中の失敗で食い違うので、この関数で 1 回の処理にしています。Server Action の `saveShelfLayout` から呼びます。

引数 | 内容
---|---
p_shelf_id | 本棚
p_expected_version | 画面が持っている版番号（`layout_version`）
p_row_count・p_dividers | 保存する段数と仕切り
p_locations | 本ごとの段・区画 `[{ item_id, shelf_row, shelf_compartment }]`。その棚の本のうち、ここにない本は段・区画を空にする

- **完成形を受け取る**ので、同じ内容を何回送っても結果は同じです。保存は済んでいたのに返事が届かず送り直した場合も、成功として今の版番号を返します
- **版番号が食い違えば保存しません**（ほかの画面での変更を古い状態で上書きしないため）。版番号が null のときも拒否します
- **アプリから本の段・区画を入れるのは、この関数だけです**。`placeOnShelf` で入れられるようにすると、版番号の照合を通らない経路ができるので、足さないでください
- 書き換えるのは値が変わる本の行だけです。段・区画を入れる UPDATE と空にする UPDATE の 2 回ですが、1 つのトランザクションなので、途中の状態は残りません
- `security invoker` なので、中でも RLS がかかります。呼べるのはログインしたユーザーだけです

エラーコード | 意味
---|---
MB404 | 本棚が見つからない（他人の本棚も含む）
MB409 | 版番号が食い違う
MB422 | 版番号・段数・仕切り・本の場所の値がおかしい

## アクセス制御（RLS）

テーブル | 読む | 書く
---|---|---
books・categories | 誰でも | サーバーのみ（secret key）
users | 本人のみ | 本人のみ（更新）
collection_items・shelves・tags | 本人のみ | 本人のみ。collection_items は他人の本棚を指定できない
collection_item_tags | 自分の本の分だけ | 自分の本に自分のタグだけ付け外しできる

画面での表示・非表示はセキュリティではありません。データは RLS と Server Action で守っています。
