import type { Category } from "@/features/books/server";
import type { CollectionItem } from "@/features/collection/server";

import type { RankingRow } from "../_components/ranking/RankingTable";
import { UNCATEGORIZED } from "./fromBookshelf";

// 自分のコレクション（getMyCollection）を、PC の各画面の形に変える

const RANKING_LIMIT = 5;

function categoryNameOf(item: CollectionItem, categories: Category[]) {
  const slug = item.book.category;
  return (slug && categories.find((c) => c.slug === slug)?.name) ?? UNCATEGORIZED;
}

// ---------- ランキング ----------

export type RankingView = {
  rows: RankingRow[];
  /** お宝度が出ている（店頭価格を入れた）本の冊数 */
  scoredCount: number;
};

// お宝度の高い順。同点はスキャンが新しい順。店頭価格を入れていない本は含めない
export function toRankingView(items: CollectionItem[], categories: Category[]): RankingView {
  const scored = items
    .filter((item): item is CollectionItem & { treasure: NonNullable<CollectionItem["treasure"]> } =>
      item.treasure !== null,
    )
    .sort(
      (a, b) =>
        b.treasure.score - a.treasure.score ||
        (b.scanned_at ?? "").localeCompare(a.scanned_at ?? ""),
    );

  return {
    scoredCount: scored.length,
    rows: scored.slice(0, RANKING_LIMIT).map((item, i) => ({
      id: item.id,
      rank: i + 1,
      title: item.book.title,
      author: item.book.author ?? "著者不明",
      category: categoryNameOf(item, categories),
      score: item.treasure.score,
      grade: item.treasure.rank,
    })),
  };
}
