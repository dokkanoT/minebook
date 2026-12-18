import type { Category } from "@/features/books/server";
import type { CollectionItem } from "@/features/collection/server";

import { BOOK_STATUS, type BookStatus } from "../_components/bookshelf/BookTile";
import type { ScanRecord } from "../_components/history/ScanTable";
import type { RankingRow } from "../_components/ranking/RankingTable";
import { UNCATEGORIZED } from "./fromBookshelf";

// 自分のコレクション（getMyCollection）を、PC の各画面の形に変える

const RANKING_LIMIT = 5;
const TIME_ZONE = "Asia/Tokyo";

const isBookStatus = (status: string | null): status is BookStatus =>
  status !== null && Object.hasOwn(BOOK_STATUS, status);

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
      coverUrl: item.book.cover_url,
      category: categoryNameOf(item, categories),
      score: item.treasure.score,
      grade: item.treasure.rank,
    })),
  };
}

// ---------- 発見履歴 ----------

// "2026/10/14 10:32"（日本時間）
const scannedAtFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const yearMonthDayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

// 日本時間の年・月・日
function jstParts(date: Date) {
  const parts = Object.fromEntries(
    yearMonthDayFormat.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export type HistoryView = {
  records: ScanRecord[];
  stats: {
    /** 今月（日本時間）にスキャンして保存した冊数 */
    monthTotal: number;
    /** 全期間の冊数 */
    allTotal: number;
    /** 店名を入れた店の数 */
    shopCount: number;
    /** いちばん多く保存した店。店名が 1 件もなければ null */
    topShop: string | null;
  };
  calendar: { year: number; month: number; counts: Record<number, number> };
};

export function toHistoryView(items: CollectionItem[], now: Date): HistoryView {
  const today = jstParts(now);
  const counts: Record<number, number> = {};
  const shops = new Map<string, number>();
  let monthTotal = 0;

  for (const item of items) {
    if (item.scanned_at) {
      const scanned = jstParts(new Date(item.scanned_at));
      if (scanned.year === today.year && scanned.month === today.month) {
        monthTotal += 1;
        counts[scanned.day] = (counts[scanned.day] ?? 0) + 1;
      }
    }
    const shop = item.store_name?.trim();
    if (shop) shops.set(shop, (shops.get(shop) ?? 0) + 1);
  }

  const topShop = [...shops].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    records: items.map((item) => ({
      id: item.id,
      scannedAt: item.scanned_at ? scannedAtFormat.format(new Date(item.scanned_at)) : "—",
      title: item.book.title,
      shop: item.store_name?.trim() || "—",
      price: item.store_price,
      result: item.treasure ? `お宝度 ${item.treasure.score}（${item.treasure.rank}）` : "未判定",
      status: isBookStatus(item.status) ? item.status : null,
    })),
    stats: { monthTotal, allTotal: items.length, shopCount: shops.size, topShop },
    calendar: { year: today.year, month: today.month, counts },
  };
}
