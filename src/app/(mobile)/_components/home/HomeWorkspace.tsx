'use client';

import React, { startTransition, useMemo, useOptimistic, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { HomeView } from './HomeView';
import {
  removeFromCollection,
  updateCollectionItem,
} from '@/features/collection/actions';
import { COLLECTION_ITEM_NOT_FOUND } from '@/features/collection/messages';
import { isNextRedirectError } from '@/lib/utils/next-errors';
import { BookBottomSheet } from '../book/BookBottomSheet';
import { evaluateBookPrice } from '../../_data/bookEvaluation';
import type { BookItem, FlagType, SheetState } from '../../_data/types';

type OptimisticBookUpdate =
  | {
      type: 'evaluate';
      id: string;
      shopPrice: number;
      rank: BookItem['rank'];
      treasureScore: number;
    }
  | { type: 'flag'; id: string; flag: FlagType };

function applyBookUpdate(
  books: BookItem[],
  update: OptimisticBookUpdate,
): BookItem[] {
  return books.map((book) => {
    if (book.id !== update.id) return book;
    if (update.type === 'evaluate') {
      return {
        ...book,
        isEvaluated: true,
        shopPrice: update.shopPrice,
        rank: update.rank,
        treasureScore: update.treasureScore,
      };
    }
    return { ...book, flag: update.flag };
  });
}

interface HomeWorkspaceProps {
  /** サーバーで取得した一覧。保存・削除のたびに refresh() で新しい値が届く */
  initialBooks: BookItem[];
}

/**
 * ホーム画面の端末側インタラクション（書籍選択・ボトムシート・価格評価・フラグ更新・削除）を管理するクライアント部品
 */
export function HomeWorkspace({ initialBooks }: HomeWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const visibleBaseBooks = useMemo(
    () =>
      hiddenIds.size === 0
        ? initialBooks
        : initialBooks.filter((b) => !hiddenIds.has(b.id)),
    [initialBooks, hiddenIds],
  );
  const [books, applyOptimistic] = useOptimistic(visibleBaseBooks, applyBookUpdate);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>('closed');
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedBook = books.find((b) => b.id === selectedBookId) ?? null;

  // 他画面へ遷移して戻ったときにシートが開きっぱなしにならないよう閉じる
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (!pathname.startsWith('/home') && pathname !== '/') {
      if (sheetState !== 'closed') setSheetState('closed');
      if (selectedBookId !== null) setSelectedBookId(null);
    }
  }

  if (selectedBookId !== null && !selectedBook) {
    setSelectedBookId(null);
    if (sheetState !== 'closed') setSheetState('closed');
  }

  const handleBookClick = (book: BookItem) => {
    setSaveError(null);
    setSelectedBookId(book.id);
    setSheetState('half');
  };

  // 保存が終わる前に画面を先に更新し、失敗したら自動で保存前の状態に戻す
  // startTransition の中で投げ直したエラーは React が受け取るので、
  // ログイン切れのリダイレクトも Next.js が処理できる
  const saveToCollection = (
    book: BookItem,
    updates: { storePrice?: number; status?: FlagType },
    optimisticUpdate: OptimisticBookUpdate,
  ) => {
    const { collectionItemId } = book;

    startTransition(async () => {
      applyOptimistic(optimisticUpdate);
      if (!collectionItemId) return;

      try {
        const res = await updateCollectionItem({
          id: collectionItemId,
          storePrice: updates.storePrice,
          status:
            updates.status === undefined
              ? undefined
              : updates.status === 'none'
                ? null
                : updates.status,
        });
        setSaveError(res.ok ? null : res.error);
      } catch (err) {
        if (isNextRedirectError(err)) throw err;
        setSaveError('DBへの保存中にエラーが発生しました。');
      }
    });
  };

  const handleExecuteEvaluation = (price: number) => {
    if (!selectedBook) return;

    const { rank, score } = evaluateBookPrice(selectedBook, price);

    saveToCollection(
      selectedBook,
      { storePrice: price },
      {
        type: 'evaluate',
        id: selectedBook.id,
        shopPrice: price,
        rank,
        treasureScore: score,
      },
    );
  };

  const handleSetFlag = (flag: FlagType) => {
    if (!selectedBook) return;
    saveToCollection(
      selectedBook,
      { status: flag },
      { type: 'flag', id: selectedBook.id, flag },
    );
  };

  const handleDeleteBook = async (
    book: BookItem,
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (book.collectionItemId) {
      try {
        const res = await removeFromCollection({ id: book.collectionItemId });
        if (!res.ok) {
          if (res.error !== COLLECTION_ITEM_NOT_FOUND) {
            return { ok: false, error: res.error };
          }
          // すでに削除済みだった場合は refresh() が走らないため、一覧から明示的に隠す
          setHiddenIds((prev) => new Set(prev).add(book.id));
        }
      } catch (err) {
        if (isNextRedirectError(err)) throw err;
        return { ok: false, error: '削除中にエラーが発生しました。' };
      }
    } else {
      setHiddenIds((prev) => new Set(prev).add(book.id));
    }

    if (selectedBookId === book.id) {
      setSelectedBookId(null);
      setSheetState('closed');
      setSaveError(null);
    }

    return { ok: true };
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
      <HomeView
        books={books}
        saveError={sheetState === 'closed' ? saveError : null}
        onDismissError={() => setSaveError(null)}
        onBookClick={handleBookClick}
        onDeleteBook={handleDeleteBook}
        onStartScan={() => router.push('/scan')}
      />

      <BookBottomSheet
        sheetState={sheetState}
        selectedBook={selectedBook}
        saveError={saveError}
        onClose={() => setSheetState('closed')}
        onSetSheetState={setSheetState}
        onEvaluate={handleExecuteEvaluation}
        onSetFlag={handleSetFlag}
      />
    </div>
  );
}
