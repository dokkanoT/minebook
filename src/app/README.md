# app ディレクトリ仕様

`src/app/` は **URL と画面** を置く場所。データ取得・更新は `features/`、画面をまたいで使う部品は `components/` に置く。

> Next.js 16 は学習データや古い記事と仕様が違う。迷ったら `node_modules/next/dist/docs/` を読む。

## ルート一覧

URL | ファイル | 端末 | ログイン | 担当
---|---|---|---|---
`/` | `page.tsx` | 両方 | – | バックエンド（振り分け専用。下記）
`/login` | `(auth)/login/page.tsx` | 両方 | 不要（ログイン済みは振り分け先へ） | 見た目：スマホ / 仕組み：バックエンド
`/register` | `(auth)/register/page.tsx` | 両方 | 不要（ログイン済みは振り分け先へ） | 見た目：スマホ / 仕組み：バックエンド
`/dashboard` | `(dashboard)/dashboard/page.tsx` | PC | 必要 | PC
`/dashboard/bookshelf` | `(dashboard)/dashboard/bookshelf/page.tsx` | PC | 必要 | PC
`/dashboard/collection` | `(dashboard)/dashboard/collection/page.tsx` | PC | 必要 | PC
`/dashboard/ranking` | `(dashboard)/dashboard/ranking/page.tsx` | PC | 必要 | PC
`/dashboard/history` | `(dashboard)/dashboard/history/page.tsx` | PC | 必要 | PC
`/dashboard/analysis` | `(dashboard)/dashboard/analysis/page.tsx` | PC | 必要 | PC
`/home` | `(mobile)/home/page.tsx` | スマホ | 必要 | スマホ
`/scan` | `(mobile)/scan/page.tsx` | スマホ | 必要 | スマホ
`/books/[isbn]` | `books/[isbn]/page.tsx` | 両方 | 不要 | スマホ
`/auth/confirm` | `auth/confirm/route.ts`（確認メールと Google ログインの戻り先） | – | – | バックエンド
`/api/*` | `api/**/route.ts`（いまはない） | – | – | バックエンド

### `/` の振り分け（`src/proxy.ts`）

```text
/ にアクセス
 ├─ 未ログイン → /login
 └─ ログイン済み
     ├─ スマホ（User-Agent が mobile）→ /home
     └─ それ以外（PC・タブレット）    → /dashboard
```

- ログイン・登録・メール確認の後は `/` に戻るので、ここで各端末の画面に振り分けられる
- ログイン済みで `/login` `/register` を開いた場合も同じ振り分け先へ
- **`/` に画面を作らない**（`page.tsx` や `(dashboard)/page.tsx`・`(mobile)/page.tsx` を置かない。どれも `/` になり、重複するとビルドエラー）
- iPad の Safari は PC として判定される（タブレットは PC 扱いの方針なので問題なし）

### 注意

- 「ログイン必要」のパスは `src/proxy.ts` の `PROTECTED_PATHS` で未ログイン時に `/login` へリダイレクトされる。下の階層も含まれる（`/dashboard` を入れると `/dashboard/bookshelf` も守られる）。**`/dashboard` `/home` `/scan` の外にページを追加・URL を変更したら `PROTECTED_PATHS` も更新する**（バックエンドに依頼）
- `(auth)` `(dashboard)` `(mobile)` は route group で **URL には出ない**。端末で画面を出し分ける仕組みではないので、PC 向けページもスマホ幅で崩れない程度にはしておく
- 「両方」のページはレスポンシブな 1 画面にして、担当を 1 人に決める（同じファイルを 2 人で触らない）

## 置いてよいファイル

ファイル | 用途 | 備考
---|---|---
`page.tsx` | 画面 | Server Component（`"use client"` を付けない）
`layout.tsx` | 共通の枠（ナビ・サイドバー） | `(dashboard)/layout.tsx` は PC、`(mobile)/layout.tsx` はスマホ担当
`loading.tsx` | 読み込み中の表示 | スケルトンなど
`error.tsx` | エラー時の表示 | `"use client"` 必須。props は `error` と `retry`
`not-found.tsx` | 404 表示 | `notFound()` を呼ぶと表示される
`route.ts` | API エンドポイント | **バックエンドのみ**。画面からの更新は Server Action を使う
`_components/` | その画面でしか使わない部品 | `_` で始まるフォルダは URL にならない。`(mobile)/_components/`・`(dashboard)/dashboard/_components/`
`_data/` | その画面でしか使わない型・変換・計算・仮データ | 例：`(mobile)/_data/fromCollection.ts`（DB のデータを画面の形に変える）。仮データ（`mockData.ts` など）は DB につないだら消す

- 画面をまたいで使う部品は `components/` に置く（下記）
- データの取得・更新（Supabase を呼ぶ処理）は `features/` に置き、`_data/` には置かない

## page.tsx の書き方

```tsx
// (dashboard)/dashboard/collection/page.tsx（例）
import { Suspense } from "react";

import { getMyCollection } from "@/features/collection/server";

import { CollectionList } from "../_components/collection/CollectionList";

export default function CollectionPage() {
  return (
    <main>
      <h1>コレクション</h1>
      {/* ログインユーザーのデータを読む部分は Suspense の中に入れる */}
      <Suspense fallback={<p>読み込み中...</p>}>
        <MyCollection />
      </Suspense>
    </main>
  );
}

async function MyCollection() {
  const items = await getMyCollection();
  return <CollectionList items={items} />;
}
```

### ルール

1. **データは `features/*/server.ts` や `features/*/dal.ts` の関数で取る。** `page.tsx` や部品から Supabase を直接呼ばない（`@/lib/supabase/*` を import しない）
2. **更新は `features/*/actions.ts` の Server Action を使う。** フォームの `action` やボタンの `onClick` から呼ぶ
3. **Cookie・ログインユーザー・`params`・`searchParams` を読む処理は `<Suspense>` の中に置く。** Cache Components が有効なので、外に置くと `pnpm build` が失敗する（`/login` が実例）
4. **`layout.tsx` のトップレベルでログインユーザーを `await` しない。** 配下のページ全体が遅くなる。ユーザー名表示などは Suspense で囲んだ小さい部品に分ける
5. **`params` と `searchParams` は Promise。** `const { isbn } = await params;` のように await する
6. **画面の見た目の制御（未ログイン時に隠す等）はセキュリティではない。** データの保護は Server Action / DAL と RLS で行っている

## components / features との関係

```text
app/（画面）
 ├─ (mobile)/_components/, _data/                    スマホの画面でしか使わない部品・データ（スマホ担当）
 ├─ (dashboard)/dashboard/_components/, _data/       PC の画面でしか使わない部品・データ（PC 担当）
 ├─ features/<機能>/server.ts, actions.ts, dal.ts   データ取得・更新（バックエンド担当）
 ├─ features/<機能>/components/                     機能に結びついた部品（ログインフォーム等）
 └─ components/
     ├─ common/    両方で使うアプリ固有の部品（BookCard など）
     └─ ui/        Panel・Badge など見た目だけの汎用部品
```

- 部品はデータを props で受け取る。Supabase を直接呼ばない（`@/lib/supabase/*` を import しない）。更新は Server Action を呼ぶ
- `(mobile)` と `(dashboard)` の `_components` `_data` はお互いを import しない。両方で必要になったら `components/` に移す
- 部品は PascalCase の 1 ファイル 1 コンポーネント（`ShelfGrid.tsx`）、named export

## よく使う import

用途 | import
---|---
ログインユーザー取得（Server Component） | `getCurrentUser` / `requireUser` from `@/features/auth/dal`
ログイン・登録・ログアウト | `signIn` / `signUp` / `signInWithGoogle` / `signOut` from `@/features/auth/actions`
ISBN から書籍情報を取得 | `lookupBook` from `@/features/books/actions`
カテゴリーの一覧（slug と表示名、表示順） | `getCategories` from `@/features/books/server`
自分のコレクション一覧・1件（本棚・カテゴリー・タグで絞り込み可。お宝度 `treasure` 付きで、店頭価格がない本は null） | `getMyCollection` / `getCollectionItem` from `@/features/collection/server`
本の登録・更新・削除（棚への配置は `placeOnShelf`） | `addToCollection` / `updateCollectionItem` / `removeFromCollection` from `@/features/collection/actions`
自分の本棚一覧（冊数付き） | `getMyShelves` from `@/features/shelves/server`
本棚画面用のデータ（棚ごとの本を並び順で・平均お宝度・収集プール。棚の色・段数・仕切り・版番号と、本の段・区画も） | `getMyBookshelf` from `@/features/shelves/server`
本を棚に置く・並び替え・別の棚へ移動 / 棚から外す | `placeOnShelf` / `removeFromShelf` from `@/features/shelves/actions`
本棚の作成・名前と色の変更・削除 | `createShelf` / `updateShelf` / `deleteShelf` from `@/features/shelves/actions`
本棚の段数・仕切り・本の段と区画をまとめて保存 | `saveShelfLayout` from `@/features/shelves/actions`（色・段数・仕切りの決まりは `@/features/shelves/layout`）
自分のタグ一覧 | `getMyTags` from `@/features/tags/server`
タグの作成・編集・削除、本へのタグ付け | `createTag` / `editTag` / `deleteTag` / `setItemTags` from `@/features/tags/actions`
DB の行の型 | `Tables<"books">` など from `@/types/database`

### Server Action の戻り値

`actions.ts` の関数（認証まわりを除く）は `ActionResult` を返す（`@/lib/utils/action-result`）。例外は投げないので `ok` で分岐する。

```ts
const result = await createShelf({ name });
if (!result.ok) {
  // result.error: 画面にそのまま出せるメッセージ
  // result.fieldErrors?.name: 項目ごとのエラー
  return;
}
result.data.id;
```

成功時は `refresh()` で今のページのデータが自動で再取得されるので、フロントで再読み込みする必要はない。

例外は `saveShelfLayout`。画面がもう新しい状態を持っているので、成功しても再取得しない。DB での保存に失敗したとき（版番号の食い違いなど）は再取得するが、入力チェックで失敗したときは再取得しない。

### 本棚の段・区画を保存するとき

- 段・区画を変えられるのは `saveShelfLayout` だけ。棚にない本を区画に置くときは、`placeOnShelf` で棚に置いてから `saveShelfLayout` で段・区画を保存する
- `expectedVersion` には、その棚の最新の版番号（前回の保存の戻り値 `version` か、再取得した `layoutVersion`）を渡す
- 同じ棚の保存は、前の保存の戻り値を待ってから次を送る。待たずに送ると古い版番号のまま届き、自分の保存どうしで食い違いになる
