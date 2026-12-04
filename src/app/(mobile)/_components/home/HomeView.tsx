'use client';

import React, { useState, useTransition } from 'react';
import { BookOpen, Clock, ShoppingCart, Ban, Trash2, X } from 'lucide-react';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { isNextRedirectError } from '@/lib/utils/next-errors';
import type { BookItem, FlagType } from '../../_data/types';
import { BookCover } from '../book/BookCover';
import { DeleteBookDialog } from '../book/DeleteBookDialog';

export type DeleteHomeBookResult =
  | { ok: true }
  | { ok: false; error: string }
  | boolean
  | void;

interface HomeViewProps {
  books: BookItem[];
  saveError?: string | null;
  onDismissError?: () => void;
  onBookClick: (book: BookItem) => void;
  onDeleteBook?: (
    book: BookItem,
  ) => Promise<DeleteHomeBookResult> | DeleteHomeBookResult;
  onStartScan: () => void;
}

export function HomeView({
  books,
  saveError,
  onDismissError,
  onBookClick,
  onDeleteBook,
  onStartScan,
}: HomeViewProps) {
  const [pendingDeleteBook, setPendingDeleteBook] = useState<BookItem | null>(
    null,
  );
  const [isDeleting, startDeleteTransition] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleOpenDeleteDialog = (book: BookItem) => {
    setDeleteError(null);
    setPendingDeleteBook(book);
  };

  const handleCancelDelete = () => {
    if (isDeleting) return;
    setDeleteError(null);
    setPendingDeleteBook(null);
  };

  const handleConfirmDelete = () => {
    const targetBook = pendingDeleteBook;
    if (!targetBook || isDeleting || !onDeleteBook) return;
    setDeleteError(null);

    startDeleteTransition(async () => {
      try {
        const result = await onDeleteBook(targetBook);
        if (result === false) {
          setDeleteError('削除に失敗しました。再度お試しください。');
          return;
        }
        if (typeof result === 'object' && result !== null && !result.ok) {
          setDeleteError(result.error);
          return;
        }
        setPendingDeleteBook(null);
      } catch (err) {
        // ログイン切れなどの転送はエラー表示にせず、そのまま Next.js に任せる
        if (isNextRedirectError(err)) throw err;
        setDeleteError(
          err instanceof Error ? err.message : '削除中にエラーが発生しました。',
        );
      }
    });
  };

  const renderFlagBadge = (flag?: FlagType) => {
    switch (flag) {
      case 'purchased':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
            <ShoppingCart className="w-3 h-3" /> 購入済
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
            <Clock className="w-3 h-3" /> 保留中
          </span>
        );
      case 'skip':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-300">
            <Ban className="w-3 h-3" /> 見送り
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
      {/* ヘッダー */}
      <header className="px-5 py-4 border-b border-gray-200 flex items-center gap-2.5 bg-white shrink-0">
        <BookOpen className="w-6 h-6 stroke-[2.2]" />
        <h1 className="text-xl font-bold tracking-tight">MineBook</h1>
        <div className="ml-auto">
          <SignOutButton />
        </div>
      </header>

      <div className="p-5 flex-1 flex flex-col min-h-0">
        {/* キャッチコピー */}
        <section className="mt-1 shrink-0">
          <h2 className="text-2xl font-bold leading-snug">
            気になる一冊を、<br />
            あなたの本棚へ。
          </h2>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            裏表紙のISBNをスキャンして、<br />
            店頭での発見を残しましょう。
          </p>
        </section>

        <hr className="my-5 border-gray-200 shrink-0" />

        {/* 最近保存した本リスト */}
        <section className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="font-bold text-base flex items-center gap-1.5">
              最近保存した本
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                {books.length}
              </span>
            </h3>
            {books.length > 0 && (
              <span className="text-[11px] text-gray-400">タップで詳細</span>
            )}
          </div>

          {saveError && (
            <div
              role="alert"
              className="mb-3 flex items-start justify-between gap-2 text-xs text-rose-700 font-medium bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 shrink-0"
            >
              <span className="leading-snug">⚠️ {saveError}</span>
              {onDismissError && (
                <button
                  type="button"
                  onClick={onDismissError}
                  aria-label="エラー表示を閉じる"
                  className="text-rose-400 hover:text-rose-700 p-0.5 -m-0.5 rounded cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {books.length === 0 ? (
            <div className="border border-dashed border-gray-200 rounded-xl p-6 text-center bg-gray-50/50">
              <BookOpen className="w-7 h-7 text-gray-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-gray-600">
                まだ保存された本はありません
              </p>
              <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
                下の「スキャンを開始する」から本を読み取って
                <br />
                価格判定やステータスを保存できます
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-[300px] pr-1 pb-1">
              {books.map((book) => (
                <div
                  key={book.id}
                  className="w-full border border-gray-200 rounded-xl p-3 bg-gray-50/60 hover:bg-gray-100/60 transition-all flex items-center gap-2 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => onBookClick(book)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3.5 cursor-pointer active:opacity-75 touch-manipulation"
                  >
                    <BookCover
                      coverUrl={book.coverUrl}
                      title={book.title}
                      size="md"
                    />

                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs text-gray-900 truncate">
                        {book.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">
                        {book.author}
                      </p>

                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400">
                          {book.scanDate}
                        </span>
                        {!book.isEvaluated && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            <Clock className="w-2.5 h-2.5 text-amber-600" /> 未評価
                          </span>
                        )}
                        {renderFlagBadge(book.flag)}
                      </div>
                    </div>
                  </button>

                  {onDeleteBook && (
                    <button
                      type="button"
                      onClick={() => handleOpenDeleteDialog(book)}
                      aria-label={`${book.title}を削除`}
                      title="コレクションから削除"
                      className="p-2 -mr-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition-colors shrink-0 cursor-pointer touch-manipulation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* スキャン開始ボタン */}
        <div className="pt-6 pb-2 text-center mt-auto">
          <p className="text-xs text-gray-400 mb-2">本を見つけたら、ここから</p>
          <button
            type="button"
            onClick={onStartScan}
            className="w-full bg-neutral-800 hover:bg-neutral-900 active:scale-[0.99] text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-md cursor-pointer"
          >
            スキャンを開始する
          </button>
        </div>
      </div>
      </div>

      <DeleteBookDialog
        title={pendingDeleteBook?.title ?? null}
        subtitle={
          pendingDeleteBook
            ? pendingDeleteBook.author
              ? `${pendingDeleteBook.author}・${pendingDeleteBook.scanDate}`
              : pendingDeleteBook.scanDate
            : undefined
        }
        heading="マイコレクションから削除しますか？"
        description="この本を保存済みリスト（マイコレクション）から削除します。"
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
