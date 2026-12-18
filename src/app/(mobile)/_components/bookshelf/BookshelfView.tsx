'use client';

import React from 'react';
import { Library } from 'lucide-react';
import type { MobileShelf } from '../../_data/fromBookshelf';
import type { BookItem } from '../../_data/types';
import { BookshelfCabinet } from './BookshelfCabinet';
import { ShelfBookCover } from './ShelfBookCover';

const BOOKS_PER_ROW = 3;
const MIN_SHELF_ROWS = 3;

interface BookshelfViewProps {
  shelves: MobileShelf[];
  selectedShelfId: string | null;
  onSelectShelf: (shelfId: string) => void;
  onBookClick: (book: BookItem) => void;
}

function chunkBooks(books: BookItem[], size: number): BookItem[][] {
  const rows: BookItem[][] = [];
  for (let i = 0; i < books.length; i += size) {
    rows.push(books.slice(i, i + size));
  }
  return rows;
}

/**
 * スマホ閲覧専用・表表紙が並ぶ木目調本棚ビュー
 */
export function BookshelfView({
  shelves,
  selectedShelfId,
  onSelectShelf,
  onBookClick,
}: BookshelfViewProps) {
  const selectedShelf =
    shelves.find((shelf) => shelf.id === selectedShelfId) ?? shelves[0] ?? null;

  const bookRows = selectedShelf ? chunkBooks(selectedShelf.books, BOOKS_PER_ROW) : [];
  const shelfRows: BookItem[][] = [
    ...bookRows,
    ...Array.from(
      { length: Math.max(0, MIN_SHELF_ROWS - bookRows.length) },
      () => [],
    ),
  ];

  const isEmptyRepository = shelves.length === 0;
  const isSelectedShelfEmpty = Boolean(
    selectedShelf && selectedShelf.books.length === 0,
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white">
      {/* ヘッダー */}
      <header className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2 bg-white shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Library className="w-5 h-5 stroke-[2.2] text-[#9E6219] shrink-0" />
          <h1 className="text-base font-bold text-gray-900 tracking-tight truncate">
            マイ本棚
          </h1>
          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
            閲覧専用
          </span>
        </div>

        <span className="text-xs text-gray-500 tabular-nums shrink-0">
          {selectedShelf ? `${selectedShelf.books.length}冊 / ` : ''}
          {shelves.length}棚
        </span>
      </header>

      {/* 本棚切り替えタブ */}
      {shelves.length > 0 && selectedShelf && (
        <div
          role="tablist"
          aria-label="本棚の切り替え"
          className="flex items-center gap-1.5 px-4 py-2.5 bg-white border-b border-gray-200 overflow-x-auto [scrollbar-width:none] shrink-0"
        >
          {shelves.map((shelf) => {
            const isSelected = shelf.id === selectedShelf.id;
            return (
              <button
                key={shelf.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectShelf(shelf.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer touch-manipulation ${
                  isSelected
                    ? 'bg-[#9E6219] text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200/70'
                }`}
              >
                <span className="max-w-[140px] truncate">{shelf.name}</span>
                <span
                  className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-gray-500'
                  }`}
                >
                  {shelf.books.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 木製本棚キャビネット */}
      <div
        key={selectedShelf?.id ?? 'empty'}
        className="flex-1 min-h-0 overflow-y-auto p-2.5 bg-[#efe7dc]"
      >
        <BookshelfCabinet
          rows={shelfRows.map((rowBooks, rowIndex) => {
            if (isEmptyRepository && rowIndex === 1) {
              return (
                <div
                  key={rowIndex}
                  className="relative z-20 my-auto flex justify-center pb-3"
                >
                  <div className="bg-white/95 backdrop-blur-xs border border-amber-200 rounded-2xl px-4 py-4 text-center shadow-md max-w-[270px]">
                    <Library className="w-6 h-6 text-[#9E6219] mx-auto mb-1.5" />
                    <p className="text-xs font-bold text-gray-900">
                      まだ本棚がありません
                    </p>
                    <p className="text-[11px] text-gray-600 mt-1 leading-relaxed">
                      PC 画面の「本棚」から棚を作成して本を並べると、ここでも表表紙を並べて眺められます。
                    </p>
                  </div>
                </div>
              );
            }

            if (!isEmptyRepository && isSelectedShelfEmpty && rowIndex === 0) {
              return (
                <div
                  key={rowIndex}
                  className="relative z-20 my-auto flex justify-center pb-3"
                >
                  <p className="bg-white/92 text-stone-700 border border-amber-200/80 rounded-xl px-3.5 py-2 text-[11px] font-medium text-center shadow-sm">
                    この本棚にはまだ本が置かれていません
                    <br />
                    <span className="text-[10px] text-stone-500">
                      PC 画面の「本棚」から本を配置できます
                    </span>
                  </p>
                </div>
              );
            }

            if (rowBooks.length > 0) {
              return (
                <div
                  key={rowIndex}
                  className="relative z-20 grid grid-cols-3 gap-3.5 items-end"
                >
                  {rowBooks.map((book) => (
                    <ShelfBookCover
                      key={book.id}
                      book={book}
                      onClick={onBookClick}
                    />
                  ))}
                </div>
              );
            }

            return null;
          })}
        />
      </div>
    </div>
  );
}
