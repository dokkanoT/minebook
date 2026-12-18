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

// ログインユーザーの保存済みの本（スキャンが新しい順）
async function MyBooks() {
  const items = await getMyCollection();
  return <HomeWorkspace initialBooks={items.map(toBookItem)} />;
}
