import { Suspense } from 'react';
import { getMyCollection } from '@/features/collection/server';
import { getMyShelves } from '@/features/shelves/server';
import { BookshelfWorkspace } from '../_components/bookshelf/BookshelfWorkspace';
import { toMobileShelves } from '../_data/fromBookshelf';

export default function MobileBookshelfPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-gray-400">
          読み込み中...
        </div>
      }
    >
      <MyBookshelf />
    </Suspense>
  );
}

// ログインユーザーの本棚一覧と配置済みの本（棚内の手動並び順）
async function MyBookshelf() {
  const [shelves, items] = await Promise.all([
    getMyShelves(),
    getMyCollection(),
  ]);
  return <BookshelfWorkspace shelves={toMobileShelves(shelves, items)} />;
}
