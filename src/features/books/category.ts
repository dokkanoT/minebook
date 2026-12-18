// 楽天ブックスのジャンル（"001" = 本 の直下 6 桁）→ アプリのカテゴリー（categories.slug）
// 名前は楽天のジャンル検索 API（BooksGenre/Search）の一覧と同じにしてある。
// 楽天の一覧と食い違いがないかは scripts/check-rakuten-genres.mjs で確かめる（2026-12-18 に照合済み）
//
// category の意味
// - カテゴリーの slug：そのカテゴリーにする
// - "skip"：判型や売り方のジャンルで内容を表さないので、ほかのジャンルを優先する
// - null：内容は表すが合うカテゴリーがない。ほかのジャンルでも決まらなければ「その他」
export type RakutenGenreRule = {
  name: string;
  category: string | null;
  // 下のジャンル（9 桁）で内容が分かれるもの。ここにないときは category を使う
  children?: Record<string, { name: string; category: string }>;
};

export const SKIP = "skip";

export const RAKUTEN_BOOK_GENRES: Record<string, RakutenGenreRule> = {
  "001001": { name: "漫画（コミック）", category: "comic" },
  "001002": { name: "語学・学習参考書", category: "study" },
  "001003": { name: "絵本・児童書・図鑑", category: "kids" },
  "001004": { name: "小説・エッセイ", category: "novel" },
  "001005": { name: "パソコン・システム開発", category: "computer" },
  "001006": { name: "ビジネス・経済・就職", category: "business" },
  "001007": { name: "旅行・留学・アウトドア", category: "lifestyle" },
  "001008": { name: "人文・思想・社会", category: "humanities" },
  "001009": { name: "ホビー・スポーツ・美術", category: "hobby" },
  "001010": { name: "美容・暮らし・健康・料理", category: "lifestyle" },
  "001011": { name: "エンタメ・ゲーム", category: "hobby" },
  "001012": { name: "科学・技術", category: "science" },
  "001013": { name: "写真集・タレント", category: "hobby" },
  "001016": { name: "資格・検定", category: "study" },
  "001017": { name: "ライトノベル", category: "light_novel" },
  "001018": { name: "楽譜", category: "hobby" },
  "001019": { name: "文庫", category: SKIP },
  "001020": { name: "新書", category: SKIP },
  "001021": {
    name: "ボーイズラブ（BL）",
    category: null,
    children: {
      "001021001": { name: "小説", category: "novel" },
      "001021002": { name: "コミック", category: "comic" },
    },
  },
  "001022": { name: "付録付き", category: SKIP },
  "001023": { name: "バーゲン本", category: SKIP },
  "001025": { name: "セット本", category: SKIP },
  "001026": { name: "カレンダー・手帳・家計簿", category: null },
  "001027": { name: "文具・雑貨", category: null },
  "001028": { name: "医学・薬学・看護学・歯科学", category: "science" },
  "001029": {
    name: "ティーンズラブ（TL）",
    category: null,
    children: {
      "001029001": { name: "小説", category: "novel" },
      "001029002": { name: "コミック", category: "comic" },
    },
  },
};

// booksGenreId（スラッシュ区切りで複数）からカテゴリーを決める。判定できなければ null
export function categoryFromRakutenGenre(genreId: string | null) {
  if (!genreId) return null;

  const ids = genreId
    .split("/")
    .map((id) => id.trim())
    .filter((id) => id.startsWith("001"));

  let hasContentGenre = false;
  for (const id of ids) {
    const rule = RAKUTEN_BOOK_GENRES[id.slice(0, 6)];
    if (rule?.category === SKIP) continue;
    hasContentGenre = true;

    const category = rule?.children?.[id.slice(0, 9)]?.category ?? rule?.category;
    if (category) return category;
  }

  // 判型などのジャンルしかない（文庫の小説など）場合は、内容が分からないので未判定にする
  return hasContentGenre ? "other" : null;
}
