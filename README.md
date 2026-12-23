# MineBook とは？

古本屋で見つけた本を、スマホでスキャンして記録し、PC の本棚に並べて楽しむ Web アプリです。

例えば、古本屋の棚で気になる本を見つけたら、裏表紙のバーコードをスマホで読み取る。書名や定価が自動で出てくるので、店頭価格を入れると「お宝度」が S / A / B / C / D で分かります。買った本はコレクションに残り、家に帰ってから PC で眺められます。

- 公開 URL：https://trident-minebook.vercel.app/
- キャッチコピー：古本との出会いを、持ち帰れる本棚へ。

## 試し方

ログインが必要です。新規登録（メールアドレスとパスワード）か、Google アカウントで入れます。

1. 公開 URL を開き、新規登録またはログインする
2. スマホでは「ホーム」、PC・タブレットでは「ダッシュボード」が開く
3. スマホの「ISBN スキャン」タブで、裏表紙のバーコードの**上段（978〜）**を枠に合わせる。読み取れると、書名と書影が下の「読取済みリスト」に追加される
4. カメラが使えないときは、「バーコードが読めない場合はこちら（ISBN手入力）」を開いて、ISBN を入力しても追加できる
5. リストの本を開き、店頭価格を入れて「判定する！」を押すと、お宝度（S / A / B / C / D）が出て、自分のコレクションに保存される
6. 右上の旗のボタンから「購入（レジへ）」「保留（棚に戻した）」「見送り（今回はパス）」を選ぶと、本に状態が付く

カメラは https のページでしか使えません。公開 URL ならそのまま使えます。

ホーム画面に追加すると、アドレスバーのないアプリのように開けます。iPhone は Safari の共有ボタンから「ホーム画面に追加」、Android は Chrome のメニューから「アプリをインストール」、PC は Chrome のアドレスバーのインストールボタンから追加します。

## しくみ

### お宝度の判定

「価値のある本が、価値の割に安く売られているか」（掘り出し物度）を 0〜100 点で出し、点数から S / A / B / C / D のランクを決めます。

```
お宝度 = 本の価値 × (0.35 + 0.65 × お得さ) × 1.25
```

| 材料 | 中身 |
|---|---|
| 本の価値 | 楽天ブックスのレビュー（件数が少ないうちは ★3.5 に寄せる）、希少性（レビューの少なさ・発売からの年数）、プレミア価格の加点 |
| お得さ | 税込の定価から、店頭価格がどれだけ安いか。定価が分からない本は「普通」扱い |

| ランク | お宝度 |
|---|---|
| S | 65 以上 |
| A | 50〜64 |
| B | 35〜49 |
| C | 20〜34 |
| D | 19 以下 |

- 計算は [src/features/treasure/score.ts](src/features/treasure/score.ts) の `calcTreasure` 1 か所にまとめ、スマホ・PC の両方から呼んでいます
- 点数は DB に保存せず、表示するたびに計算します
- 決めた理由や試算は [docs/treasure-score.md](docs/treasure-score.md) にあります

### バーコードの読み取り

本の裏表紙にはバーコードが 2 段あります。上段が ISBN（978 / 979 で始まる 13 桁）、下段は価格などのコード（192 で始まる）です。

| 工夫 | 中身 |
|---|---|
| 上段だけを読む | 978 / 979 で始まり、チェックディジットが合うものだけを ISBN として扱う。下段は無視する |
| 二重に追加しない | 同じ本を映し続けている間は 1 回だけ追加する。3 秒以上映らなかった後にもう一度映すと、また読み取る |
| 端末に合わせて読み取り方を変える | Android の Chrome などはブラウザ内蔵の `BarcodeDetector` を使う。iPhone の Safari には内蔵機能がないので、ライブラリ（zxing の wasm 版）で読み取る |
| ライト | ライトを操作できる端末だけにボタンを出す（iPhone の Safari は非対応） |

コードは [src/app/(mobile)/_components/scan/](src/app/(mobile)/_components/scan/) の `useBarcodeScanner.ts` と `CameraPreview.tsx` にあります。

### 書籍情報の取得

```mermaid
flowchart LR
    S["スマホで ISBN を読み取る"] --> A["lookupBook（Server Action）"]
    A --> DB{"books に<br/>登録済み？"}
    DB -- "はい" --> R["書籍情報を返す"]
    DB -- "いいえ" --> O["openBD"]
    DB -- "いいえ" --> K["楽天ブックス API"]
    O --> M["まとめる<br/>（openBD を優先し、<br/>足りない項目とジャンルを楽天で補う）"]
    K --> M
    M --> W["books に登録"]
    W --> R
```

- はじめて読み取った本だけ、サーバーが外部 API から取得して `books`（書籍マスター）に登録します。2 回目からは `books` から返すので速くなります
- openBD と楽天ブックス API は同時に呼びます。片方が落ちていても、もう片方で書名が取れれば登録します
- カテゴリーは、楽天ブックスのジャンルから自動で決めます。決められない本は「未分類」になります
- 楽天ブックス API のキーがなくても動きます。その場合、カテゴリーは未分類になり、openBD にない本は登録できません

### データの守り方

- データの読み書きは Supabase の RLS（行レベルセキュリティ）で守っています。自分のコレクション・本棚・タグは、自分しか読み書きできません
- `books`（書籍マスター）は、ブラウザからは書き込めません。サーバーだけが書き込みます
- 画面の表示・非表示はセキュリティではありません。データの保護は Server Action と RLS で行っています
- ログインが必要なページは [src/proxy.ts](src/proxy.ts) で、未ログインなら `/login` に移動させます

## いまの状態

- [x] ログイン・新規登録（メール + パスワード、Google）
- [x] 端末による振り分け（スマホは `/home`、PC・タブレットは `/dashboard`）
- [x] スマホ：ISBN から書籍情報を取得（openBD・楽天ブックス）
- [x] スマホ：カメラでバーコードを読み取る
- [x] スマホ：店頭価格からお宝度を判定する
- [x] スマホ：購入・保留・見送りを選んで、コレクションに保存する
- [x] スマホ：ホームで価格の判定と購入・保留・見送りを変えると、コレクションに保存する
- [x] サーバー側の関数（コレクション・本棚・タグの取得と更新）
- [x] カメラの読み取りを、実機（iPhone・Android）で確認する
- [x] スマホ：ホームの一覧を、保存したコレクションにつなぐ
- [x] PC：本棚・ランキング・発見履歴を DB につなぐ
- [x] PC：ダッシュボード（関心分析を含む）を DB につなぐ
- [x] お宝度の判定ルールを決めて、スマホ・PC の本棚で使う
- [x] 404 ページと、予期しないエラーの画面
- [x] ホーム画面に追加して、アプリのように開ける（PWA。オフラインと通知はなし）

## 技術スタック

| 用途 | 使用技術 |
|---|---|
| フレームワーク | Next.js 16（App Router有効） |
| 言語 | TypeScript v5.9 |
| スタイル | Tailwind CSS v4 |
| アイコン | lucide-react |
| 認証 | Supabase Auth（メール + パスワード、Google） |
| DB | Supabase（PostgreSQL + RLS）。スキーマは Supabase CLI のマイグレーションで管理 |
| 書籍情報 | openBD、楽天ブックス API |
| バーコード | BarcodeDetector API、barcode-detector（zxing-wasm） |
| ホーム画面への追加（PWA） | Web App Manifest（Next.js の `manifest.ts`）。Service Worker は使わない |
| 本棚の並び順 | fractional-indexing（並べ替えても他の本の位置を書き換えない） |
| 入力チェック | zod |
| テスト | Vitest |
| パッケージ管理 | pnpm |
| CI | GitHub Actions（lint・テスト・ビルド・型チェック） |
| ホスティング | Vercel |

## 動かし方

Node.js 24 で確認しています（[.node-version](.node-version)）。pnpm は Corepack で入れます。

```bash
corepack enable
pnpm install
```

`.env.local` を作り、次の値を入れます。

| 変数 | 必須 | 中身 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 必須 | Supabase の Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 必須 | Publishable key（または旧形式の anon key） |
| `SUPABASE_SECRET_KEY` | 必須 | Secret key。`books` の登録に使う。サーバー専用なので `NEXT_PUBLIC_` を付けない |
| `RAKUTEN_APPLICATION_ID` | 任意 | 楽天ウェブサービスのアプリ ID。楽天の 3 つは、そろえて入れたときだけ使われる |
| `RAKUTEN_ACCESS_KEY` | 任意 | 楽天ウェブサービスのアクセスキー |
| `RAKUTEN_REFERER` | 任意 | 楽天のアプリ設定に登録した Web サイト URL。localhost で動かすときも、登録済みの URL（本番の URL）を入れる |

新しい Supabase プロジェクトを使うときは、はじめに 1 回だけテーブルを作ります。

```bash
pnpm exec supabase login
pnpm exec supabase link
pnpm db:push
```

Google ログインも使うときは、Supabase のダッシュボードで Google プロバイダーを有効にします。メール + パスワードだけなら不要です。

```bash
pnpm dev
```

| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバーを起動 |
| `pnpm build` | 本番ビルド |
| `pnpm start` | ビルドしたものを起動 |
| `pnpm lint` | コード解析 |
| `pnpm typecheck` | 型チェック |
| `pnpm test` | テスト（`*.test.ts`）を実行。`pnpm exec vitest` なら、ファイルを変えるたびに実行し直す |
| `pnpm db:new <名前>` | マイグレーションのファイルを作る |
| `pnpm db:push` | 未適用のマイグレーションを反映する |
| `pnpm db:pull` | リモートのスキーマを取り込む |
| `pnpm db:types` | `src/types/database.ts` を作り直す |
| `node --env-file=.env.local scripts/backfill-books.mjs` | 登録済みの本の発売日とレビューを取り直し、空の書影とカテゴリーを補う（確認だけ。`--apply` を付けると DB を更新） |
| `node --env-file=.env.local scripts/check-rakuten-genres.mjs` | カテゴリーの対応表を楽天ブックスのジャンル一覧と照らし合わせる（DB は変えない） |

### Docker で動かす

バージョンのタグを付けると、本番用の Docker イメージが GitHub の Packages に載ります。Node.js や pnpm を入れなくても動かせます。

```bash
docker run --platform linux/amd64 -p 3000:3000 --env-file .env.local ghcr.io/dokkanot/minebook:latest
```

- イメージに接続先の値は入っていません。起動するときに `.env.local` から渡します（値を `"` で囲んでいると、`"` も値として読まれるので外してください）
- `latest` の代わりに `1.0.2` のように書くと、そのバージョンを動かせます

### 開発で気をつけること

- **スマホでカメラやホーム画面への追加を試すときは https が必要です。** スマホから `http://<PC の IP アドレス>:3000` で開くと、どちらも使えません。Vercel のプレビュー URL で試してください
- **Google ログインの戻り先は、Supabase の Redirect URLs に登録が必要です。** 登録していない URL から始めると、ログイン後に本番の URL に戻されます
- **スキーマの変更はダッシュボードで直接行わず、マイグレーションで管理します。** 初回だけ `pnpm exec supabase login` と `pnpm exec supabase link` が必要です
- **Next.js 16 は、古い記事や学習データと仕様が違います。** 迷ったら `node_modules/next/dist/docs/` を読みます

## 認証の使い方

フロントエンド（PC・スマホ）からは、次を使います。

| 用途 | import |
|---|---|
| ログイン / 登録 / ログアウト（`useActionState` 対応） | `signIn` / `signUp` / `signOut` from `@/features/auth/actions` |
| Google でログイン・登録（`<form action>` に渡す） | `signInWithGoogle` from `@/features/auth/actions` |
| Google ログインのボタン | `GoogleSignInButton` from `@/features/auth/components/GoogleSignInButton` |
| ログアウトのボタン | `SignOutButton` from `@/features/auth/components/SignOutButton` |
| フォーム状態の型 | `AuthFormState` from `@/features/auth/types` |
| Server Component でユーザー取得 | `getCurrentUser` / `requireUser` from `@/features/auth/dal` |
| Client Component から Supabase | `createClient` from `@/lib/supabase/client` |

- フォームの name 属性：`email` / `password` / `displayName`（登録のみ）/ `next`（ログインのみ・hidden）
- Google ログインはブラウザから Supabase を直接呼ばず、必ず `signInWithGoogle` を使います。フォームに `next`（hidden）を入れると、ログイン後にそのページへ戻ります
- LINE・Instagram などのアプリ内ブラウザでは、Google ログインが使えません（Google の制限）。メール + パスワードも残しておきます
- `/login` のエラー表示：`?error=confirm_failed`（メール確認・Google ログインの失敗）/ `?error=oauth_failed`（Google ログインを開始できなかった）

書籍・コレクション・本棚・タグの関数は [src/app/README.md](src/app/README.md) の「よく使う import」にまとめています。

## ディレクトリ構成

```
src/
  app/
    (auth)/          ログイン・新規登録
    (mobile)/        スマホの画面（ホーム・ISBN スキャン・本棚）
    (dashboard)/     PC の画面（ダッシュボード・本棚・ランキング・発見履歴）
    auth/confirm/    確認メールと Google ログインの戻り先
    not-found.tsx    404 ページ
    global-error.tsx 予期しないエラーの画面（レイアウトごと壊れたとき）
    manifest.ts      ホーム画面に追加したときの名前・アイコン・開き方
    favicon.ico・apple-icon.png  タブと iPhone のアイコン
  components/        画面をまたいで使う部品（common / ui）。画面専用の部品は各画面の _components/ に置く
  features/
    auth/            ログイン・登録・ログアウト、ログインユーザーの取得
    books/           ISBN から書籍情報を取得して books に登録
    collection/      自分のコレクションの取得・登録・更新・削除
    shelves/         本棚の作成・並べ替え・本の配置
    tags/            タグの作成・本へのタグ付け
    treasure/        お宝度の計算（スマホ・PC 共通）
  lib/
    openbd/          openBD API
    rakuten/         楽天ブックス API
    supabase/        Supabase のクライアント（サーバー用・ブラウザ用）
    utils/           ISBN の正規化など
  types/database.ts  DB の型（pnpm db:types で生成）
  proxy.ts           ログインが必要なページの保護と、端末による振り分け
public/icons/        ホーム画面のアイコン（Android・PC 用）
supabase/migrations/ DB のマイグレーション
scripts/             手で動かすスクリプト（登録済みの本の取り直し・楽天ジャンルの照合）
docs/                要件・DB・API・お宝度の資料（requests/ はメンバーへの依頼メモで、Git には入れない）
```

画面（`src/app/`）の書き方・担当・ルールは [src/app/README.md](src/app/README.md) に書いています。

## ドキュメント

- [src/app/README.md](src/app/README.md)：画面の仕様・担当・書き方
- [CONTRIBUTING.md](CONTRIBUTING.md)：ブランチと Pull Request のルール
- [docs/requirements.md](docs/requirements.md)：要件定義
- [docs/database.md](docs/database.md)：DB の設計
- [docs/api.md](docs/api.md)：API
- [docs/treasure-score.md](docs/treasure-score.md)：お宝度の判定ルールと、決めた理由
