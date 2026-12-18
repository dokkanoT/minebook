import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

import { categoryFromRakutenGenre } from "../src/features/books/category.ts";

const PAGE_SIZE = 300;
const API_TIMEOUT_MS = 5_000;
const REQUEST_INTERVAL_MS = 250;
const OPENBD_ENDPOINT = "https://api.openbd.jp/v1/get";
const RAKUTEN_ENDPOINT =
  "https://openapi.rakuten.co.jp/services/api/BooksBook/Search/20170404";

loadEnvironmentFiles();

const applyChanges = process.argv.includes("--apply");
const isbnFilter = getOption("--isbn");

if (isbnFilter && !/^\d{13}$/.test(isbnFilter)) {
  throw new Error("--isbn には13桁のISBNを指定してください。");
}

const requiredEnv = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "RAKUTEN_APPLICATION_ID",
  "RAKUTEN_ACCESS_KEY",
  "RAKUTEN_REFERER",
];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
  throw new Error(`必要な環境変数が未設定です: ${missingEnv.join(", ")}`);
}

let rakutenOrigin;
try {
  rakutenOrigin = new URL(process.env.RAKUTEN_REFERER).origin;
} catch {
  throw new Error("RAKUTEN_REFERER には有効なURLを設定してください。");
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

async function main() {
  const { data: categories, error: categoryError } = await supabase
    .from("categories")
    .select("slug");
  if (categoryError) throw categoryError;

  const categorySlugs = new Set(categories.map(({ slug }) => slug));
  let scanned = 0;
  let candidates = 0;
  let updated = 0;
  let unchanged = 0;

  console.log(
    `${applyChanges ? "APPLY" : "DRY-RUN"}: 書影または分類が不足している本を検索します。`,
  );
  if (isbnFilter) console.log(`対象ISBN: ${isbnFilter}`);

  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from("books")
      .select("isbn, title, cover_url, category, rakuten_genre_id")
      .order("isbn")
      .range(offset, offset + PAGE_SIZE - 1);

    if (isbnFilter) query = query.eq("isbn", isbnFilter);

    const { data: books, error } = await query;
    if (error) throw error;
    if (books.length === 0) break;

    for (const book of books) {
      scanned += 1;
      const missingCover = isBlank(book.cover_url);
      const missingCategory =
        isBlank(book.category) || !categorySlugs.has(book.category);

      if (!missingCover && !missingCategory) continue;

      candidates += 1;
      const [openbdResult, rakutenResult] = await Promise.allSettled([
        fetchBookFromOpenBD(book.isbn),
        fetchBookFromRakuten(book.isbn),
      ]);

      if (
        openbdResult.status === "rejected" &&
        rakutenResult.status === "rejected"
      ) {
        console.warn(`${book.isbn}: 両APIの検索に失敗しました。`);
        unchanged += 1;
        await delay(REQUEST_INTERVAL_MS);
        continue;
      }

      if (openbdResult.status === "rejected") {
        console.warn(`${book.isbn}: OpenBDの検索に失敗しました。`);
      }
      if (rakutenResult.status === "rejected") {
        console.warn(`${book.isbn}: 楽天APIの検索に失敗しました。`);
      }

      const openbd =
        openbdResult.status === "fulfilled" ? openbdResult.value : null;
      const rakuten =
        rakutenResult.status === "fulfilled" ? rakutenResult.value : null;
      const genreId = rakuten?.genreId || book.rakuten_genre_id || null;
      const category = categoryFromRakutenGenre(genreId);
      const patch = {};

      if (missingCover) {
        const coverUrl = openbd?.coverUrl || rakuten?.coverUrl || null;
        if (coverUrl) patch.cover_url = coverUrl;
      }
      if (missingCategory && category) patch.category = category;
      if (isBlank(book.rakuten_genre_id) && rakuten?.genreId) {
        patch.rakuten_genre_id = rakuten.genreId;
      }

      if (Object.keys(patch).length === 0) {
        console.log(`${book.isbn} ${book.title}: 補完できる情報はありません。`);
        unchanged += 1;
        await delay(REQUEST_INTERVAL_MS);
        continue;
      }

      const summary = describePatch(patch);
      if (!applyChanges) {
        console.log(`${book.isbn} ${book.title}: ${summary} (未更新)`);
        await delay(REQUEST_INTERVAL_MS);
        continue;
      }

      let update = supabase.from("books").update(patch).eq("isbn", book.isbn);
      for (const field of Object.keys(patch)) {
        update = addUnchangedValueGuard(update, field, book[field]);
      }

      const { data: changed, error: updateError } = await update
        .select("isbn")
        .maybeSingle();
      if (updateError) throw updateError;

      if (!changed) {
        console.log(`${book.isbn} ${book.title}: 他の更新を検知したためスキップしました。`);
        unchanged += 1;
      } else {
        console.log(`${book.isbn} ${book.title}: ${summary} (更新済み)`);
        updated += 1;
      }

      await delay(REQUEST_INTERVAL_MS);
    }

    if (books.length < PAGE_SIZE || isbnFilter) break;
  }

  console.log(
    `完了: 確認 ${scanned}冊 / 再検索 ${candidates}冊 / 更新 ${updated}冊 / 補完なし・競合 ${unchanged}冊`,
  );
  if (!applyChanges) {
    console.log("DBは変更していません。書き込みには --apply を付けて再実行してください。");
  }
}

async function fetchBookFromOpenBD(isbn) {
  const response = await fetch(
    `${OPENBD_ENDPOINT}?isbn=${encodeURIComponent(isbn)}`,
    { signal: AbortSignal.timeout(API_TIMEOUT_MS) },
  );
  if (!response.ok) throw new Error(`OpenBD request failed: ${response.status}`);

  const [item] = await response.json();
  if (!item?.summary?.title) return null;

  return { coverUrl: item.summary.cover || null };
}

async function fetchBookFromRakuten(isbn) {
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APPLICATION_ID,
    accessKey: process.env.RAKUTEN_ACCESS_KEY,
    isbn,
    format: "json",
    formatVersion: "2",
    outOfStockFlag: "1",
  });
  const response = await fetch(`${RAKUTEN_ENDPOINT}?${params}`, {
    headers: {
      Referer: process.env.RAKUTEN_REFERER,
      Origin: rakutenOrigin,
    },
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Rakuten request failed: ${response.status}`);
  }

  const [item] = (await response.json()).Items ?? [];
  if (!item?.title) return null;

  return {
    coverUrl: item.largeImageUrl || null,
    genreId: item.booksGenreId || null,
  };
}

function addUnchangedValueGuard(query, field, value) {
  return value == null
    ? query.is(field, null)
    : query.eq(field, value);
}

function describePatch(patch) {
  const details = [];
  if (patch.cover_url) details.push("書影あり");
  if (patch.category) details.push(`分類=${patch.category}`);
  if (patch.rakuten_genre_id) details.push("楽天ジャンルIDあり");
  return details.join(" / ");
}

function isBlank(value) {
  return typeof value !== "string" || value.trim().length === 0;
}

function getOption(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1] || null;
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function loadEnvironmentFiles() {
  const nodeEnvironment = process.env.NODE_ENV || "development";
  const envFiles = [
    `.env.${nodeEnvironment}.local`,
    ...(nodeEnvironment === "test" ? [] : [".env.local"]),
    `.env.${nodeEnvironment}`,
    ".env",
  ];

  for (const envFile of envFiles) {
    if (existsSync(envFile)) process.loadEnvFile(envFile);
  }
}

await main();
