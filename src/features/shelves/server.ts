import "server-only";

import { requireUser } from "@/features/auth/dal";
import { calcTreasure, type Rank } from "@/features/treasure/score";
import { createClient } from "@/lib/supabase/server";

import {
  DEFAULT_SHELF_COLOR,
  isCellInLayout,
  parseShelfDividers,
  SHELF_COLORS,
  type ShelfCell,
  type ShelfColor,
  type ShelfDividers,
} from "./layout";

export type { ShelfColor } from "./layout";

export type ShelfWithCount = {
  id: string;
  name: string;
  createdAt: string;
  itemCount: number;
};

// 自分の本棚一覧（作成順）と各本棚の冊数
export async function getMyShelves(): Promise<ShelfWithCount[]> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("shelves")
    .select("id, name, created_at, collection_items(count)")
    .eq("user_id", user.id)
    .order("created_at");
  if (error) throw error;

  return data.map((shelf) => ({
    id: shelf.id,
    name: shelf.name,
    createdAt: shelf.created_at,
    itemCount: shelf.collection_items[0]?.count ?? 0,
  }));
}

export type BookshelfItem = {
  itemId: string;
  isbn: string;
  title: string;
  author: string | null;
  // categories.slug（未分類は null）
  category: string | null;
  // お宝度（0〜100）とランク。店頭価格が入っていない本（未評価）は null
  treasureScore: number | null;
  treasureRank: Rank | null;
  shelfId: string | null;
  // 配置済みの棚の名前（未配置は null）
  shelfName: string | null;
  // 購入・保留・見送り（purchased / pending / skip）。未選択は null
  status: string | null;
  scannedAt: string;
  // 棚の何段目・どの区画に置いたか。未配置の本と、場所を決めていない本は null（画面が自動で並べる）
  cell: ShelfCell | null;
};

export type BookshelfShelf = {
  id: string;
  name: string;
  color: ShelfColor;
  // 段数（1〜6）
  rowCount: number;
  // 段ごとの仕切りの位置（棚の幅に対する %）。長さは rowCount と同じ
  dividers: ShelfDividers;
  // 段数・仕切り・本の区画の版番号。saveShelfLayout の expectedVersion に渡す
  layoutVersion: number;
  // 手動の並び順（shelf_position 順）
  items: BookshelfItem[];
  // お宝度が付いている本の平均。1 冊もなければ null
  averageTreasureScore: number | null;
};

export type Bookshelf = {
  shelves: BookshelfShelf[];
  // 収集プール「すべて」（スキャンが新しい順）。「未配置」は shelfId === null で絞り込む
  pool: BookshelfItem[];
};

// 本棚画面用：棚（作成順）と棚ごとの本、収集プール
export async function getMyBookshelf(): Promise<Bookshelf> {
  const user = await requireUser();
  const supabase = await createClient();

  // 必ず棚（版番号）を先に、本（段・区画）をあとに読む。並行して読まないこと。
  // 間に別の画面の保存が入っても「古い版番号と新しい区画」になり、次の保存は版番号の食い違いで止まる。
  // 逆になると「新しい版番号と古い区画」になり、別の画面の変更を上書きしてしまう
  const shelvesResult = await supabase
    .from("shelves")
    .select("id, name, color, row_count, dividers, layout_version")
    .eq("user_id", user.id)
    .order("created_at");
  if (shelvesResult.error) throw shelvesResult.error;
  const itemsResult = await supabase
    .from("collection_items")
    .select(
      "id, isbn, shelf_id, shelf_position, shelf_row, shelf_compartment, store_price, status, scanned_at, book:books!inner(title, author, category, list_price, review_average, review_count, published_date)",
    )
    .eq("user_id", user.id)
    .order("scanned_at", { ascending: false });
  if (itemsResult.error) throw itemsResult.error;

  const shelfLayouts = new Map(
    shelvesResult.data.map((s) => [
      s.id,
      {
        name: s.name,
        color: isShelfColor(s.color) ? s.color : DEFAULT_SHELF_COLOR,
        rowCount: s.row_count,
        dividers: parseShelfDividers(s.dividers, s.row_count),
        layoutVersion: s.layout_version,
      },
    ]),
  );
  const now = new Date();
  const pool = itemsResult.data.map((row) => {
    const treasure =
      row.store_price !== null
        ? calcTreasure(
            {
              listPrice: row.book.list_price,
              storePrice: row.store_price,
              reviewAverage: row.book.review_average,
              reviewCount: row.book.review_count,
              publishedDate: row.book.published_date,
            },
            now,
          )
        : null;
    return {
      position: row.shelf_position,
      item: {
        itemId: row.id,
        isbn: row.isbn,
        title: row.book.title,
        author: row.book.author,
        category: row.book.category,
        treasureScore: treasure?.score ?? null,
        treasureRank: treasure?.rank ?? null,
        shelfId: row.shelf_id,
        shelfName: row.shelf_id
          ? (shelfLayouts.get(row.shelf_id)?.name ?? null)
          : null,
        status: row.status,
        scannedAt: row.scanned_at,
        cell: toCell(row, shelfLayouts),
      } satisfies BookshelfItem,
    };
  });

  const shelves = shelvesResult.data.map((shelf) => {
    const items = pool
      .filter((p) => p.item.shelfId === shelf.id)
      // DB の collate "C" と同じバイト順で比較する（localeCompare は使わない）
      .sort((a, b) => ((a.position ?? "") < (b.position ?? "") ? -1 : 1))
      .map((p) => p.item);
    const scores = items
      .map((i) => i.treasureScore)
      .filter((s): s is number => s !== null);
    const layout = shelfLayouts.get(shelf.id)!;
    return {
      id: shelf.id,
      name: shelf.name,
      color: layout.color,
      rowCount: layout.rowCount,
      dividers: layout.dividers,
      layoutVersion: layout.layoutVersion,
      items,
      averageTreasureScore:
        scores.length > 0
          ? scores.reduce((sum, s) => sum + s, 0) / scores.length
          : null,
    };
  });

  return { shelves, pool: pool.map((p) => p.item) };
}

const isShelfColor = (color: string): color is ShelfColor =>
  (SHELF_COLORS as readonly string[]).includes(color);

// 段・区画が今の棚の形の外を指していたら（古いデータなど）、場所を決めていない本として扱う
function toCell(
  row: { shelf_id: string | null; shelf_row: number | null; shelf_compartment: number | null },
  shelfLayouts: Map<string, { rowCount: number; dividers: ShelfDividers }>,
): ShelfCell | null {
  if (!row.shelf_id || row.shelf_row === null || row.shelf_compartment === null) {
    return null;
  }
  const layout = shelfLayouts.get(row.shelf_id);
  const cell = { row: row.shelf_row, compartment: row.shelf_compartment };
  return layout && isCellInLayout(cell, layout.rowCount, layout.dividers) ? cell : null;
}
