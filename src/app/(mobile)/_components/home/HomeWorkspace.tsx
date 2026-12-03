'use client';

import React, { startTransition, useState } from 'react';
import { useRouter } from 'next/navigation';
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

interface HomeWorkspaceProps {
  initialBooks: BookItem[];
}

/**
 * ホーム画面の端末側インタラクション（書籍選択・ボトムシート・価格評価・フラグ更新）を管理するクライアント部品
 */
export function HomeWorkspace({ initialBooks }: HomeWorkspaceProps) {
  const router = useRouter();
  const [books, setBooks] = useState<BookItem[]>(initialBooks);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(
    initialBooks[0] ?? null,
  );
  const [sheetState, setSheetState] = useState<SheetState>('closed');
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleBookClick = (book: BookItem) => {
    setSaveError(null);
    setSelectedBook(book);
    setSheetState('half');
  };

  // 画面は先に書き換え、DB への保存は裏で行う（失敗したらシートにエラーを出す）
  // startTransition の中で投げ直したエラーは React が受け取るので、
  // ログイン切れのリダイレクトも Next.js が処理できる
  const saveToCollection = (
    book: BookItem,
    updates: { storePrice?: number; status?: FlagType },
  ) => {
    const { collectionItemId } = book;
    if (book.isMock || !collectionItemId) return;

    startTransition(async () => {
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

    const { rank } = evaluateBookPrice(selectedBook.originalPrice, price);

    const updatedBook: BookItem = {
      ...selectedBook,
      isEvaluated: true,
      shopPrice: price,
      rank,
    };

    setSelectedBook(updatedBook);
    setBooks((prev) => prev.map((b) => (b.id === selectedBook.id ? updatedBook : b)));
    saveToCollection(updatedBook, { storePrice: price });
  };

  const handleSetFlag = (flag: FlagType) => {
    if (!selectedBook) return;
    const updatedBook = { ...selectedBook, flag };
    setSelectedBook(updatedBook);
    setBooks((prev) => prev.map((b) => (b.id === selectedBook.id ? updatedBook : b)));
    saveToCollection(updatedBook, { status: flag });
  };

  const handleDeleteBook = async (
    book: BookItem,
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!book.isMock && book.collectionItemId) {
      try {
        const res = await removeFromCollection({ id: book.collectionItemId });
        // 別の画面・端末ですでに削除済みなら、目的は達成済みとしてリストからも消す
        if (!res.ok && res.error !== COLLECTION_ITEM_NOT_FOUND) {
          return { ok: false, error: res.error };
        }
      } catch (err) {
        if (isNextRedirectError(err)) throw err;
        return { ok: false, error: '削除中にエラーが発生しました。' };
      }
    }

    setBooks((prev) => prev.filter((b) => b.id !== book.id));
    if (selectedBook?.id === book.id) {
      setSelectedBook(null);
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
