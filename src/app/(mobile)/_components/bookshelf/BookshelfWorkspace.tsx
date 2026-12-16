'use client';

import React, { useState } from 'react';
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
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(
    () => shelves[0]?.id ?? null,
  );
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>('closed');

  const handleBookClick = (book: BookItem) => {
    setSelectedBook(book);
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
