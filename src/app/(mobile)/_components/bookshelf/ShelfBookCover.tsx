'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import type { BookItem } from '../../_data/types';

interface ShelfBookCoverProps {
  book: BookItem;
  onClick: (book: BookItem) => void;
}

/**
 * 本棚の棚板の上に立てて並べる表表紙コンポーネント。
 * 書影がない、または読み込みに失敗した本はタイトル入りの装丁風表紙を表示する。
 */
export function ShelfBookCover({ book, onClick }: ShelfBookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const canShowImage = Boolean(book.coverUrl) && failedUrl !== book.coverUrl;

  return (
    <button
      type="button"
      onClick={() => onClick(book)}
      aria-label={`${book.title}（${book.author}）の詳細を見る`}
      className="group relative w-full aspect-[2/3] rounded-[2px] overflow-hidden bg-[#f5efe4] shadow-[0_6px_8px_-1px_rgba(20,8,0,0.72),3px_3px_8px_rgba(20,8,0,0.42)] ring-1 ring-black/25 border-r border-[#ece4d4]/80 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer touch-manipulation text-left"
    >
      {canShowImage && book.coverUrl ? (
        <Image
          src={book.coverUrl}
          alt={`${book.title}の表紙`}
          fill
          sizes="(max-width: 420px) 28vw, 115px"
          unoptimized
          onError={() => setFailedUrl(book.coverUrl ?? null)}
          className="object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#faf6ee] via-[#f1e7d5] to-[#e4d2b6] p-2 pl-2.5 flex flex-col justify-between">
          <span className="block w-full h-0.5 bg-[#9E6219]/40 rounded-full" />
          <p className="text-[11px] font-bold text-stone-800 leading-snug line-clamp-4 break-words">
            {book.title}
          </p>
          <p className="text-[9px] text-stone-600 truncate">{book.author}</p>
        </div>
      )}

      {/* 左端の製本折り目と光沢ハイライト */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-r from-black/22 via-white/20 to-transparent"
      />
      {/* 棚板との接地影 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-t from-black/25 to-transparent"
      />
    </button>
  );
}
