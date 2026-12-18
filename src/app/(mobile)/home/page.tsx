import { Suspense } from 'react';
import { getMyCollection } from '@/features/collection/server';
import { HomeSkeleton } from '../_components/home/HomeSkeleton';
import { HomeWorkspace } from '../_components/home/HomeWorkspace';
import { toBookItem } from '../_data/fromCollection';

export default function MobileHomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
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
