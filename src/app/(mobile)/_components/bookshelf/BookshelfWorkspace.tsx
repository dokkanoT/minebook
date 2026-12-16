'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import type { MobileShelf } from '../../_data/fromBookshelf';
import type { BookItem, SheetState } from '../../_data/types';
import { BookBottomSheet } from '../book/BookBottomSheet';
import { BookshelfView } from './BookshelfView';

interface BookshelfWorkspaceProps {
  shelves: MobileShelf[];
}

/**
 * スマホ閲覧専用の本棚画面を管理するクライアント部品（棚切り替え・詳細シート表示）
 */
export function BookshelfWorkspace({ shelves }: BookshelfWorkspaceProps) {
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(
    () => shelves[0]?.id ?? null,
  );
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>('closed');

  const selectedBook =
    shelves.flatMap((s) => s.books).find((b) => b.id === selectedBookId) ??
    null;

  // 他タブ等へ遷移して戻ってきたときに古いシートが開きっぱなしにならないよう閉じる
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (!pathname.startsWith('/bookshelf')) {
      if (sheetState !== 'closed') setSheetState('closed');
      if (selectedBookId !== null) setSelectedBookId(null);
    }
  }

  // 別画面で削除・棚から外された本が開かれていた場合は閉じる
  if (selectedBookId !== null && !selectedBook) {
    setSelectedBookId(null);
    if (sheetState !== 'closed') setSheetState('closed');
  }

  const handleBookClick = (book: BookItem) => {
    setSelectedBookId(book.id);
    setSheetState('half');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
      <BookshelfView
        shelves={shelves}
        selectedShelfId={selectedShelfId}
        onSelectShelf={setSelectedShelfId}
        onBookClick={handleBookClick}
      />

      <BookBottomSheet
        readOnly
        sheetState={sheetState}
        selectedBook={selectedBook}
        onClose={() => setSheetState('closed')}
        onSetSheetState={setSheetState}
      />
    </div>
  );
}
