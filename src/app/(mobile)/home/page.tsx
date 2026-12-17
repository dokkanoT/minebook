import { Suspense } from 'react';
import { getMyCollection } from '@/features/collection/server';
import { HomeWorkspace } from '../_components/home/HomeWorkspace';
import { toBookItem } from '../_data/fromCollection';

export default function MobileHomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-gray-400">
          読み込み中...
        </div>
      }
    >
      <MyBooks />
    </Suspense>
  );
}

const RECENT_BOOKS_LIMIT = 10;

// ログインユーザーの最近保存した本（スキャンが新しい順に最大10冊）
async function MyBooks() {
  const items = await getMyCollection({ limit: RECENT_BOOKS_LIMIT });
  return <HomeWorkspace initialBooks={items.map(toBookItem)} />;
}
