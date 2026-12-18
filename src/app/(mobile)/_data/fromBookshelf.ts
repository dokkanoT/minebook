import type { CollectionItem } from '@/features/collection/server';
import type { ShelfWithCount } from '@/features/shelves/server';
import { toBookItem } from './fromCollection';
import type { BookItem } from './types';

export interface MobileShelf {
  id: string;
  name: string;
  books: BookItem[];
}

// DB の collate "C" と同じバイト順で比較する（localeCompare は使わない）
function compareShelfPosition(a: string | null, b: string | null): number {
  const posA = a ?? '';
  const posB = b ?? '';
  if (posA < posB) return -1;
  if (posA > posB) return 1;
  return 0;
}

/**
 * 自分の本棚一覧とコレクションを、スマホ閲覧用の棚データ配列に変換する
 */
export function toMobileShelves(
  shelves: ShelfWithCount[],
  items: CollectionItem[],
): MobileShelf[] {
  const itemsByShelfId = new Map<string, CollectionItem[]>();

  for (const item of items) {
    if (!item.shelf_id) continue;
    const list = itemsByShelfId.get(item.shelf_id) ?? [];
    list.push(item);
    itemsByShelfId.set(item.shelf_id, list);
  }

  return shelves.map((shelf) => {
    const shelfItems = [...(itemsByShelfId.get(shelf.id) ?? [])].sort((a, b) =>
      compareShelfPosition(a.shelf_position, b.shelf_position),
    );

    return {
      id: shelf.id,
      name: shelf.name,
      books: shelfItems.map(toBookItem),
    };
  });
}
