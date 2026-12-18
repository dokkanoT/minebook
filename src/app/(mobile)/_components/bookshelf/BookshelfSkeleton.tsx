import { Library } from 'lucide-react';
import { BookshelfCabinet } from './BookshelfCabinet';

const SHELF_PLACEHOLDER_COUNTS = [3, 3, 3, 3] as const;

/**
 * 本棚画面（/bookshelf）の読み込み中に表示するスケルトンスクリーン
 */
export function BookshelfSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="本棚を読み込み中"
      className="flex-1 flex flex-col min-h-0 bg-white overflow-hidden"
    >
      <span className="sr-only">読み込み中...</span>

      {/* ヘッダー枠組み */}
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

        <span
          aria-hidden="true"
          className="h-3.5 w-14 rounded bg-gray-200 animate-pulse shrink-0"
        />
      </header>

      {/* 本棚切り替えタブのプレースホルダー */}
      <div
        aria-hidden="true"
        className="flex items-center gap-1.5 px-4 py-2.5 bg-white border-b border-gray-200 overflow-hidden shrink-0"
      >
        <div className="h-7 w-20 rounded-full bg-[#9E6219]/25 animate-pulse shrink-0" />
        <div className="h-7 w-24 rounded-full bg-gray-200 animate-pulse shrink-0" />
        <div className="h-7 w-16 rounded-full bg-gray-200 animate-pulse shrink-0" />
      </div>

      {/* 木製本棚キャビネット + 表紙シルエット */}
      <div
        aria-hidden="true"
        className="flex-1 min-h-0 overflow-hidden p-2.5 bg-[#efe7dc]"
      >
        <BookshelfCabinet
          rows={SHELF_PLACEHOLDER_COUNTS.map((bookCount, rowIndex) =>
            bookCount > 0 ? (
              <div
                key={rowIndex}
                className="relative z-20 grid grid-cols-3 gap-3.5 items-end"
              >
                {Array.from({ length: bookCount }, (_, bookIndex) => (
                  <div
                    key={bookIndex}
                    className="w-full aspect-[2/3] rounded-[2px] bg-[#f5efe4]/65 shadow-[0_6px_8px_-1px_rgba(20,8,0,0.38),3px_3px_8px_rgba(20,8,0,0.22)] ring-1 ring-black/15 animate-pulse"
                  />
                ))}
              </div>
            ) : null,
          )}
        />
      </div>
    </div>
  );
}
