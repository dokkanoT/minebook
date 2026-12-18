// カテゴリーの対応表（src/features/books/category.ts）を、楽天ブックスのジャンル一覧と照らし合わせるスクリプト
// - 楽天にあるのに対応表にないジャンル（新しくできたジャンル）
// - 対応表にあるのに楽天にないジャンル（なくなったジャンル）
// - 名前が違うジャンル（ID の意味が変わった可能性がある）
// を表示する。DB は読み書きしない
//
// 使い方（.env.local の RAKUTEN_* を使う）
//   node --env-file=.env.local scripts/check-rakuten-genres.mjs

import { RAKUTEN_BOOK_GENRES } from "../src/features/books/category.ts";

const GENRE_SEARCH_ENDPOINT =
  "https://openapi.rakuten.co.jp/services/api/BooksGenre/Search/20121128";

const env = {
  applicationId: process.env.RAKUTEN_APPLICATION_ID,
  accessKey: process.env.RAKUTEN_ACCESS_KEY,
  referer: process.env.RAKUTEN_REFERER,
};
if (!env.applicationId || !env.accessKey || !env.referer) {
  console.error("RAKUTEN_APPLICATION_ID・RAKUTEN_ACCESS_KEY・RAKUTEN_REFERER が必要です（--env-file=.env.local を付けてください）");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 指定したジャンルのすぐ下のジャンルを { ID: 名前 } で返す
async function fetchChildGenres(genreId) {
  const params = new URLSearchParams({
    applicationId: env.applicationId,
    accessKey: env.accessKey,
    booksGenreId: genreId,
    format: "json",
    formatVersion: "2",
  });
  const res = await fetch(`${GENRE_SEARCH_ENDPOINT}?${params}`, {
    // Referer だけだと 403 になるので Origin も送る（src/lib/rakuten と同じ）
    headers: { Referer: env.referer, Origin: new URL(env.referer).origin },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`楽天のジャンル検索に失敗しました（${genreId}）: ${res.status}`);

  const body = await res.json();
  return Object.fromEntries(
    (body.children ?? []).map((c) => {
      const genre = c.child ?? c;
      return [genre.booksGenreId, genre.booksGenreName];
    }),
  );
}

// 楽天の一覧（actual）と対応表（expected: { ID: 名前 }）の違いを problems に足す
function compare(label, actual, expected, problems) {
  for (const [id, name] of Object.entries(actual)) {
    if (!(id in expected)) problems.push(`${label}：対応表にないジャンル ${id}「${name}」`);
    else if (expected[id] !== name) {
      problems.push(`${label}：名前が違う ${id}（対応表「${expected[id]}」/ 楽天「${name}」）`);
    }
  }
  for (const [id, name] of Object.entries(expected)) {
    if (!(id in actual)) problems.push(`${label}：楽天にないジャンル ${id}「${name}」`);
  }
}

const problems = [];

const topGenres = await fetchChildGenres("001");
compare(
  "本",
  topGenres,
  Object.fromEntries(Object.entries(RAKUTEN_BOOK_GENRES).map(([id, rule]) => [id, rule.name])),
  problems,
);

// 下のジャンルで振り分けているものは、下のジャンルも照らし合わせる
for (const [id, rule] of Object.entries(RAKUTEN_BOOK_GENRES)) {
  if (!rule.children || !(id in topGenres)) continue;
  // 続けて呼ぶと 429（回数制限）になるので間をあける
  await sleep(1500);
  const children = await fetchChildGenres(id);
  // 対応表に載せていない下のジャンル（BL の「その他」など）は、上のジャンルの扱いになるので比べない
  const listed = Object.fromEntries(Object.entries(children).filter(([childId]) => childId in rule.children));
  compare(
    rule.name,
    listed,
    Object.fromEntries(Object.entries(rule.children).map(([childId, c]) => [childId, c.name])),
    problems,
  );
}

if (problems.length === 0) {
  console.log(`対応表は楽天のジャンル一覧と一致しています（本の直下 ${Object.keys(topGenres).length} ジャンル）`);
} else {
  console.log(problems.join("\n"));
  console.log("\nsrc/features/books/category.ts を見直してください");
  process.exit(1);
}
