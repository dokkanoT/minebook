'use client';

import React, { useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ScanScreen } from './ScanScreen';
import { lookupBook } from '@/features/books/actions';
import {
  addToCollection,
  checkPurchasedBook,
  removeFromCollection,
  updateCollectionItem,
} from '@/features/collection/actions';
import { COLLECTION_ITEM_NOT_FOUND } from '@/features/collection/messages';
import { isNextRedirectError } from '@/lib/utils/next-errors';
import { BookBottomSheet } from '../book/BookBottomSheet';
import { evaluateBookPrice } from '../../_data/bookEvaluation';
import { toPublishedFields } from '../../_data/published';
import type { BookItem, FlagType, ScannedItem, SheetState } from '../../_data/types';

const scanDateFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

/**
 * スキャン画面の端末側インタラクション（ISBN検索・評価・フラグ保存・ボトムシート）を管理するクライアント部品
 */
export function ScanWorkspace() {
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [scannedList, setScannedList] = useState<ScannedItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>('closed');

  // 他画面へ遷移して戻ったときにシートが開きっぱなしにならないよう閉じる（読取履歴は残す）
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (!pathname.startsWith('/scan')) {
      if (sheetState !== 'closed') setSheetState('closed');
      if (selectedBook !== null) setSelectedBook(null);
    }
  }
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [booksById, setBooksById] = useState<Record<string, BookItem>>({});

  // 価格評価とフラグ設定の連続操作で二重登録されないよう、書籍ID単位でDB同期を直列化する
  // null は DB 側から削除済みと判明した状態（古いクロージャの collectionItemId へのフォールバックを防ぐ）
  const collectionIdRef = useRef<Record<string, string | null>>({});
  const syncQueueRef = useRef<Record<string, Promise<void>>>({});

  const resolveCollectionId = (bookId: string, fallbackId?: string) =>
    bookId in collectionIdRef.current
      ? collectionIdRef.current[bookId]
      : (fallbackId ?? null);

  const syncCollectionItemId = (
    bookId: string,
    collectionItemId: string | null,
  ) => {
    collectionIdRef.current[bookId] = collectionItemId;
    const normalized = collectionItemId ?? undefined;
    setSelectedBook((prev) =>
      prev && prev.id === bookId
        ? { ...prev, collectionItemId: normalized }
        : prev,
    );
    setBooksById((prev) => {
      const target = prev[bookId];
      if (!target) return prev;
      return {
        ...prev,
        [bookId]: { ...target, collectionItemId: normalized },
      };
    });
  };

  const handleSearchIsbn = async (isbn: string): Promise<boolean> => {
    setIsSearching(true);
    setSearchError(null);

    try {
      // 二重買い確認の失敗で書誌検索自体が止まらないようにしつつ、リダイレクトは再スローする
      const [result, purchasedResult] = await Promise.all([
        lookupBook(isbn),
        checkPurchasedBook(isbn).catch((err) => {
          if (isNextRedirectError(err)) throw err;
          return { ok: false } as const;
        }),
      ]);

      if (!result.ok) {
        if (result.error === 'invalid_isbn') {
          setSearchError('ISBN形式が正しくありません。(10桁または13桁の数字)');
        } else if (result.error === 'not_found') {
          setSearchError('該当する書籍が見つかりませんでした。');
        } else {
          setSearchError('書籍情報の取得に失敗しました。');
        }
        return false;
      }

      const dbBook = result.book;
      const itemId = `book-${dbBook.isbn}-${Date.now()}`;
      const alreadyPurchased =
        purchasedResult.ok && purchasedResult.purchased;
      const alreadyPurchasedDate =
        alreadyPurchased && purchasedResult.scannedAt
          ? scanDateFormat.format(new Date(purchasedResult.scannedAt))
          : undefined;

      const newBookItem: BookItem = {
        id: itemId,
        title: dbBook.title,
        author: dbBook.author ?? '不明',
        coverUrl: dbBook.cover_url ?? undefined,
        scanDate: scanDateFormat.format(new Date()),
        categoryTag: dbBook.category ?? undefined,
        originalPrice: dbBook.list_price ?? 0,
        shopPrice: 0,
        isbn: dbBook.isbn,
        ...toPublishedFields(dbBook),
        publisher: dbBook.publisher ?? '情報なし',
        description: dbBook.description ?? 'あらすじ情報はありません。',
        // レビューがない本は ReviewCard が表示されない
        reviewRating: dbBook.review_average ?? undefined,
        reviewCount: dbBook.review_count ?? undefined,
        reviewSource: '楽天ブックス',
        flag: 'none',
        alreadyPurchased,
        alreadyPurchasedDate,
      };

      setBooksById((prev) => ({ ...prev, [itemId]: newBookItem }));
      setScannedList((prev) => [
        {
          id: itemId,
          title: dbBook.title,
          coverUrl: dbBook.cover_url ?? undefined,
          statusText: '未評価・価格未入力',
          isEvaluated: false,
          isNew: true,
        },
        ...prev.map((b) => ({ ...b, isNew: false })),
      ]);
      return true;
    } catch (err) {
      if (isNextRedirectError(err)) throw err;
      setSearchError('書籍情報の取得中にエラーが発生しました。');
      return false;
    } finally {
      setIsSearching(false);
    }
  };

  const enqueueBookSync = (
    book: BookItem,
    updates: { storePrice?: number; status?: FlagType },
  ) => {
    if (!/^97[89]\d{10}$/.test(book.isbn)) return;

    const prevTask = syncQueueRef.current[book.id] ?? Promise.resolve();
    const nextTask = prevTask
      .catch(() => undefined)
      .then(async () => {
        const dbStatus =
          updates.status === undefined
            ? undefined
            : updates.status === 'none'
              ? null
              : updates.status;

        const existingCollectionId = resolveCollectionId(
          book.id,
          book.collectionItemId,
        );

        if (existingCollectionId) {
          const res = await updateCollectionItem({
            id: existingCollectionId,
            storePrice: updates.storePrice,
            status: dbStatus,
          });
          if (res.ok) {
            setSaveError(null);
            return;
          }
          if (res.error !== COLLECTION_ITEM_NOT_FOUND) {
            setSaveError(res.error);
            return;
          }
          // ホーム画面など別画面ですでに削除済みだった場合は、古い ID を捨てて下で保存し直す
          syncCollectionItemId(book.id, null);
        }

        const initialStatus =
          book.flag && book.flag !== 'none' ? book.flag : undefined;
        const res = await addToCollection({
          isbn: book.isbn,
          storePrice:
            updates.storePrice ?? (book.isEvaluated ? book.shopPrice : undefined),
          status: dbStatus ?? initialStatus,
        });

        if (res.ok) {
          syncCollectionItemId(book.id, res.data.id);
          setSaveError(null);
        } else {
          setSaveError(res.error);
        }
      })
      .catch((err) => {
        if (isNextRedirectError(err)) throw err;
        setSaveError('DBへの保存中にエラーが発生しました。');
      });

    syncQueueRef.current[book.id] = nextTask;
  };

  const handleOpenEvaluation = (item: ScannedItem) => {
    const existing = booksById[item.id];
    if (!existing) return;

    setSaveError(null);
    setSelectedBook(existing);
    setSheetState('half');
  };

  const handleExecuteEvaluation = (price: number) => {
    if (!selectedBook) return;

    const { rank, score } = evaluateBookPrice(selectedBook, price);
    const updatedBook: BookItem = {
      ...selectedBook,
      collectionItemId:
        resolveCollectionId(selectedBook.id, selectedBook.collectionItemId) ??
        undefined,
      isEvaluated: true,
      shopPrice: price,
      rank,
      treasureScore: score,
    };

    setSelectedBook(updatedBook);
    setBooksById((prev) => ({ ...prev, [selectedBook.id]: updatedBook }));

    // ID一致で該当の行のみステータスを更新する
    setScannedList((prev) =>
      prev.map((item) =>
        item.id === selectedBook.id
          ? {
              ...item,
              isEvaluated: true,
              rank,
              statusText: `評価済・¥${price.toLocaleString()}`,
            }
          : item,
      ),
    );
    enqueueBookSync(updatedBook, { storePrice: price });
  };

  const handleSetFlag = (flag: FlagType) => {
    if (!selectedBook) return;
    const updatedBook: BookItem = {
      ...selectedBook,
      collectionItemId:
        resolveCollectionId(selectedBook.id, selectedBook.collectionItemId) ??
        undefined,
      flag,
    };
    setSelectedBook(updatedBook);
    setBooksById((prev) => ({ ...prev, [selectedBook.id]: updatedBook }));
    enqueueBookSync(updatedBook, { status: flag });
  };

  const handleDeleteItem = async (
    item: ScannedItem,
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    // 進行中の登録・更新が完了してから collectionItemId を判定し、DBとの不整合を防ぐ
    const inFlightSync = syncQueueRef.current[item.id];
    if (inFlightSync) {
      try {
        await inFlightSync;
      } catch (err) {
        if (isNextRedirectError(err)) throw err;
      }
    }

    const targetBook = booksById[item.id];
    const collectionItemId = resolveCollectionId(
      item.id,
      targetBook?.collectionItemId,
    );

    if (collectionItemId) {
      try {
        const res = await removeFromCollection({ id: collectionItemId });
        // 別の画面・端末ですでに削除済みなら、目的は達成済みとしてリストからも消す
        if (!res.ok && res.error !== COLLECTION_ITEM_NOT_FOUND) {
          return { ok: false, error: res.error };
        }
        delete collectionIdRef.current[item.id];
      } catch (err) {
        if (isNextRedirectError(err)) throw err;
        return { ok: false, error: '削除中にエラーが発生しました。' };
      }
    }

    delete syncQueueRef.current[item.id];
    setScannedList((prev) => prev.filter((b) => b.id !== item.id));
    setBooksById((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    if (selectedBook?.id === item.id) {
      setSelectedBook(null);
      setSheetState('closed');
    }

    return { ok: true };
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
      <ScanScreen
        scannedList={scannedList}
        onOpenEvaluation={handleOpenEvaluation}
        onSearchIsbn={handleSearchIsbn}
        onDeleteItem={handleDeleteItem}
        isItemSaved={(item) =>
          Boolean(booksById[item.id]?.collectionItemId)
        }
        isSearching={isSearching}
        searchError={searchError}
        saveError={sheetState === 'closed' ? saveError : null}
        onDismissError={() => setSaveError(null)}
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
