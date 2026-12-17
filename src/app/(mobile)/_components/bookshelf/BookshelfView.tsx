'use client';

import React from 'react';
import { Library } from 'lucide-react';
import type { MobileShelf } from '../../_data/fromBookshelf';
import type { BookItem } from '../../_data/types';
import { ShelfBookCover } from './ShelfBookCover';

const BOOKS_PER_ROW = 3;
const MIN_SHELF_ROWS = 3;

const VERTICAL_WOOD_BG = "url('/images/bookshelf-wood-vertical.jpg')";
const HORIZONTAL_WOOD_BG = "url('/images/bookshelf-wood-horizontal.jpg')";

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
        <div className="relative min-h-full rounded-lg overflow-hidden shadow-[0_8px_20px_rgba(45,20,4,0.28)] flex flex-col">
          {/* 上部の天板フレーム */}
          <div
            aria-hidden="true"
            className="h-3 shrink-0 border-b border-[#633613]/70 shadow-[0_4px_8px_rgba(32,14,2,0.45)] relative z-20"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(255,235,200,0.22), rgba(70,32,8,0.28)), ${HORIZONTAL_WOOD_BG}`,
              backgroundSize: '340px 340px',
            }}
          />

          {/* 本体（左右の側板 + 背板 + 棚段） */}
          <div className="flex-1 flex min-h-0">
            {/* 左の側板 */}
            <div
              aria-hidden="true"
              className="w-3 shrink-0 border-r border-[#6b3c17]/65 shadow-[inset_-2px_0_4px_rgba(35,16,3,0.35),3px_0_8px_rgba(32,14,2,0.35)] relative z-20"
              style={{
                backgroundImage: `linear-gradient(to right, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
                backgroundSize: '320px 320px',
              }}
            />

            {/* 内側：縦木目の背板と棚段 */}
            <div
              className="flex-1 flex flex-col min-w-0"
              style={{
                backgroundColor: '#b77f4a',
                backgroundImage: `linear-gradient(90deg, rgba(45,20,4,0.22) 0%, transparent 10%, transparent 90%, rgba(45,20,4,0.24) 100%), ${VERTICAL_WOOD_BG}`,
                backgroundSize: '100% 100%, 340px 340px',
              }}
            >
              {shelfRows.map((rowBooks, rowIndex) => (
                <div key={rowIndex} className="flex-1 flex flex-col">
                  <div className="relative flex-1 min-h-[164px] px-3.5 pt-5 pb-[10px] flex flex-col justify-end">
                    {/* 上段の棚板からの影 */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
                    />

                    {/* 奥行きのある棚板（上面：本の底面が乗る水平面） */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[22px] z-10 border-t border-[#5a2f0e]/40 shadow-[inset_0_5px_8px_-3px_rgba(38,16,3,0.4)]"
                      style={{
                        backgroundImage: `linear-gradient(to bottom, rgba(48,22,5,0.28) 0%, rgba(255,244,224,0.18) 65%, rgba(255,248,232,0.3) 100%), ${HORIZONTAL_WOOD_BG}`,
                        backgroundSize: '340px 340px',
                        backgroundPosition: `0 ${(rowIndex * 97) % 240}px`,
                      }}
                    />

                    {isEmptyRepository && rowIndex === 1 && (
                      <div className="relative z-20 my-auto flex justify-center pb-3">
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
                    )}

                    {!isEmptyRepository &&
                      isSelectedShelfEmpty &&
                      rowIndex === 0 && (
                        <div className="relative z-20 my-auto flex justify-center pb-3">
                          <p className="bg-white/92 text-stone-700 border border-amber-200/80 rounded-xl px-3.5 py-2 text-[11px] font-medium text-center shadow-sm">
                            この本棚にはまだ本が置かれていません
                            <br />
                            <span className="text-[10px] text-stone-500">
                              PC 画面の「本棚」から本を配置できます
                            </span>
                          </p>
                        </div>
                      )}

                    {rowBooks.length > 0 && (
                      <div className="relative z-20 grid grid-cols-3 gap-3.5 items-end">
                        {rowBooks.map((book) => (
                          <ShelfBookCover
                            key={book.id}
                            book={book}
                            onClick={onBookClick}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 棚板の前面エッジ */}
                  <div
                    aria-hidden="true"
                    className="h-3.5 shrink-0 relative z-20 border-t border-[#ffebca]/70 border-b border-[#5b3112]/70 shadow-[0_10px_16px_-3px_rgba(24,10,2,0.58)]"
                    style={{
                      backgroundImage: `linear-gradient(to bottom, rgba(255,240,210,0.22) 0%, rgba(120,62,18,0.12) 55%, rgba(42,18,3,0.38) 100%), ${HORIZONTAL_WOOD_BG}`,
                      backgroundSize: '340px 340px',
                      backgroundPosition: `${(rowIndex * 61) % 200}px ${(rowIndex * 83) % 240}px`,
                    }}
                  />
                </div>
              ))}
            </div>

            {/* 右の側板 */}
            <div
              aria-hidden="true"
              className="w-3 shrink-0 border-l border-[#6b3c17]/65 shadow-[inset_2px_0_4px_rgba(35,16,3,0.35),-3px_0_8px_rgba(32,14,2,0.35)] relative z-20"
              style={{
                backgroundImage: `linear-gradient(to left, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
                backgroundSize: '320px 320px',
                backgroundPosition: '120px 0',
              }}
            />
          </div>

          {/* 下部の底枠トリム */}
          <div
            aria-hidden="true"
            className="h-2.5 shrink-0 border-t border-[#e8bc86]/40 relative z-20"
            style={{
              backgroundImage: `linear-gradient(to bottom, rgba(80,38,10,0.2), rgba(40,16,3,0.45)), ${HORIZONTAL_WOOD_BG}`,
              backgroundSize: '340px 340px',
              backgroundPosition: '80px 40px',
            }}
          />
        </div>
      </div>
    </div>
  );
}
