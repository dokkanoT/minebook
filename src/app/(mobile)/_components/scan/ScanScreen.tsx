'use client';

import React, { useState } from 'react';
import {
  Trash2,
  CheckCircle2,
  AlertCircle,
  Keyboard,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { BookCover } from '../book/BookCover';
import type { ScannedItem } from '../../_data/types';
import { RANK_BADGE_BG } from '../../_data/bookEvaluation';
import { CameraPreview } from './CameraPreview';
import { ScanDeleteDialog } from './ScanDeleteDialog';
import { isNextRedirectError } from '@/lib/utils/next-errors';

export type { ScannedItem };

export type DeleteScannedItemResult =
  | { ok: true }
  | { ok: false; error: string }
  | boolean
  | void;

export interface ScanScreenProps {
  onBack?: () => void;
  onOpenEvaluation?: (item: ScannedItem) => void;
  scannedList?: ScannedItem[];
  onScannedListChange?: (list: ScannedItem[]) => void;
  onSearchIsbn?: (isbn: string) => Promise<boolean | void> | boolean | void;
  onDeleteItem?: (
    item: ScannedItem,
  ) => Promise<DeleteScannedItemResult> | DeleteScannedItemResult;
  isItemSaved?: (item: ScannedItem) => boolean;
  isSearching?: boolean;
  searchError?: string | null;
  saveError?: string | null;
  onDismissError?: () => void;
}

export const ScanScreen = ({
  onOpenEvaluation,
  scannedList: externalScannedList,
  onSearchIsbn,
  onDeleteItem,
  isItemSaved,
  isSearching = false,
  searchError,
  saveError,
  onDismissError,
}: ScanScreenProps) => {
  const [isbnInput, setIsbnInput] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [internalList, setInternalList] = useState<ScannedItem[]>([]);
  const [pendingDeleteItem, setPendingDeleteItem] =
    useState<ScannedItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleIsbnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = isbnInput.trim();
    if (!trimmed || !onSearchIsbn || isSearching) return;
    const succeeded = await onSearchIsbn(trimmed);
    if (succeeded !== false) {
      setIsbnInput('');
    }
  };

  const scannedList = externalScannedList ?? internalList;

  const unevaluatedCount = scannedList.filter((item) => !item.isEvaluated).length;

  // カメラで ISBN を読み取ったとき
  const handleDetectIsbn = (isbn: string) => {
    if (isSearching) return;
    navigator.vibrate?.(50); // 読み取れたことを手に伝える（Android のみ）

    void onSearchIsbn?.(isbn);
  };

  const handleOpenDeleteDialog = (item: ScannedItem) => {
    setDeleteError(null);
    setPendingDeleteItem(item);
  };

  const handleCancelDelete = () => {
    if (isDeleting) return;
    setDeleteError(null);
    setPendingDeleteItem(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteItem || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      if (onDeleteItem) {
        const result = await onDeleteItem(pendingDeleteItem);
        if (result === false) {
          setDeleteError('削除に失敗しました。再度お試しください。');
          return;
        }
        if (typeof result === 'object' && result !== null && !result.ok) {
          setDeleteError(result.error);
          return;
        }
      } else {
        setInternalList((prev) =>
          prev.filter((b) => b.id !== pendingDeleteItem.id),
        );
      }

      setPendingDeleteItem(null);
    } catch (err) {
      // ログイン切れなどの転送はエラー表示にせず、そのまま Next.js に任せる
      if (isNextRedirectError(err)) throw err;
      setDeleteError(
        err instanceof Error ? err.message : '削除中にエラーが発生しました。',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col justify-between bg-white text-gray-900 min-h-0 relative">
      {/* ★ 確実にアニメーションを効かせるためのスタイル定義 */}
      <style>{`
        @keyframes slideInFromTopCustom {
          0% {
            opacity: 0;
            transform: translateY(-16px) scale(0.98);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .slide-down-active {
          animation: slideInFromTopCustom 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>

      {/* 上部エリア */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        {/* ヘッダー（戻るボタンを廃止し、スッキリ中央配置） */}
        <header className="px-4 py-3.5 border-b border-gray-200 flex items-center justify-center bg-white shrink-0">
          <h1 className="text-base font-bold text-gray-900 tracking-tight">
            ISBNスキャン
          </h1>
        </header>

        <div className="px-4 pt-3 pb-3 flex flex-col shrink-0 [@media(min-height:700px)]:flex-1 [@media(min-height:700px)]:min-h-0 [@media(min-height:700px)]:shrink">
          {/* 指示テキスト（一般の人が迷わない親切なガイド） */}
          <div className="text-center mb-2">
            <h2 className="text-sm font-bold text-gray-900">
              裏表紙のバーコードを枠に合わせてください
            </h2>
            <p className="text-[11px] text-amber-800 font-semibold mt-1 bg-amber-50 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-200">
              <span>※ 2段あるうちの</span>
              <span className="underline decoration-amber-500 underline-offset-2 font-black">上段（978〜）</span>
              <span>を読み取ります</span>
            </p>
          </div>

          {/* カメラプレビュー領域 */}
          <div className="w-full bg-gray-200 border border-gray-300 rounded-xl p-2 relative overflow-hidden shadow-inner shrink-0">
            <CameraPreview onDetect={handleDetectIsbn} busy={isSearching} />

            {/* 下部ステータス */}
            <p className="text-[11px] text-gray-500 mt-1.5 text-center">
              {isSearching ? (
                <span className="text-rose-600 font-bold animate-pulse">検索中...</span>
              ) : (
                '読み取れたら、自動で下部リストに追加されます'
              )}
            </p>
          </div>

          {/* ISBN手入力フォーム（折りたたみ式） */}
          <div className="mt-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowManualInput((prev) => !prev)}
              aria-expanded={showManualInput}
              aria-controls="manual-isbn-form"
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium text-gray-500 hover:text-gray-800 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer touch-manipulation"
            >
              <Keyboard className="w-3.5 h-3.5 text-gray-400" />
              <span>バーコードが読めない場合はこちら（ISBN手入力）</span>
              {showManualInput ? (
                <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              )}
            </button>

            {showManualInput && (
              <form
                id="manual-isbn-form"
                onSubmit={handleIsbnSubmit}
                className="mt-1.5 flex gap-2 animate-slide-down"
              >
                <input
                  type="text"
                  inputMode="search"
                  value={isbnInput}
                  onChange={(e) => setIsbnInput(e.target.value)}
                  placeholder="ISBNを手入力"
                  disabled={isSearching}
                  className="flex-1 bg-gray-50 border border-gray-300 focus:border-[#9E6219] focus:bg-white rounded-xl px-3 py-1.5 text-base font-medium text-gray-900 outline-none transition-all placeholder:text-gray-400"
                />
                <button
                  type="submit"
                  disabled={isSearching || !isbnInput.trim()}
                  className="bg-neutral-800 hover:bg-neutral-900 disabled:bg-gray-300 text-white font-bold px-4 py-1.5 rounded-xl text-xs transition-all active:scale-95 shrink-0 cursor-pointer"
                >
                  {isSearching ? '検索中...' : '検索'}
                </button>
              </form>
            )}
          </div>
          {searchError && (
            <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1.5 px-1">
              <span className="inline-block mr-1">⚠️</span>
              {searchError}
            </p>
          )}

          {/* 読取済みリストセクション（背の低い画面では二重スクロールを防ぐため外側1本でスクロールする） */}
          <div className="mt-3 flex flex-col shrink-0 [@media(min-height:700px)]:flex-1 [@media(min-height:700px)]:min-h-0 [@media(min-height:700px)]:shrink">
            <div className="flex items-center justify-between mb-1.5 shrink-0">
              <h3 className="font-bold text-sm text-gray-900">
                読取済みリスト
              </h3>
              <span className="text-xs text-gray-500">
                {scannedList.length}冊 / 未評価{unevaluatedCount}冊
              </span>
            </div>

            {saveError && (
              <div
                role="alert"
                className="mb-2 flex items-start justify-between gap-2 text-xs text-rose-700 font-medium bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 shrink-0"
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

            {/* スクロール可能なリスト（700px以上の画面のみ内側スクロールを有効化） */}
            <div className="space-y-2 py-0.5 pr-2 overflow-hidden [@media(min-height:700px)]:flex-1 [@media(min-height:700px)]:min-h-0 [@media(min-height:700px)]:overflow-y-auto">
              {scannedList.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6 border border-dashed border-gray-200 rounded-lg">
                  まだスキャンされた本はありません
                </p>
              ) : (
                scannedList.map((item) => (
                  <div
                    key={item.id}
                    className={`w-full border rounded-lg p-2.5 transition-all flex items-center gap-2 shadow-xs ${
                      item.isNew
                        ? 'slide-down-active bg-amber-50 border-amber-400 ring-1 ring-inset ring-amber-300/70'
                        : 'bg-gray-50/50 border-gray-300 hover:bg-gray-100/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEvaluation && onOpenEvaluation(item)}
                      className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer active:opacity-75 touch-manipulation"
                    >
                      <BookCover
                        coverUrl={item.coverUrl}
                        title={item.title}
                        size="sm"
                        highlighted={item.isNew}
                      />

                      {/* 書籍タイトルとステータス */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-xs text-gray-900 truncate">
                            {item.title}
                          </h4>
                          {item.isNew && (
                            <span className="text-[9px] font-black text-amber-700 bg-amber-200 px-1 py-0.5 rounded shrink-0">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-1.5 min-w-0">
                          {item.isEvaluated ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 inline shrink-0" />
                              {item.rank ? (
                                <>
                                  <span className="text-gray-700 font-medium truncate">
                                    {item.statusText.replace(`・${item.rank}`, '')}
                                  </span>
                                  <span
                                    className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none shrink-0 ${RANK_BADGE_BG[item.rank]}`}
                                  >
                                    RANK {item.rank}
                                  </span>
                                </>
                              ) : (
                                <span className="text-emerald-700 font-medium truncate">
                                  {item.statusText}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3 text-amber-600 inline shrink-0" />
                              <span className="truncate">{item.statusText}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* 右端の削除ボタン */}
                    <button
                      type="button"
                      onClick={() => handleOpenDeleteDialog(item)}
                      aria-label={`${item.title}を削除`}
                      title="履歴から削除"
                      className="p-2 -mr-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition-colors shrink-0 cursor-pointer touch-manipulation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 下部固定ボタン（ボトムナビゲーションバーの上にスッキリ配置） */}
      <div className="px-4 py-2.5 border-t border-gray-200 bg-white shrink-0">
        <button
          type="button"
          disabled={unevaluatedCount === 0}
          onClick={() => {
            if (unevaluatedCount > 0 && onOpenEvaluation) {
              const firstUnevaluated = scannedList.find((b) => !b.isEvaluated) || scannedList[0];
              onOpenEvaluation(firstUnevaluated);
            }
          }}
          className="w-full bg-neutral-800 hover:bg-neutral-900 disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed active:scale-[0.99] text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md text-sm cursor-pointer"
        >
          未評価の本を確認（{unevaluatedCount}冊）
        </button>
      </div>

      <ScanDeleteDialog
        item={pendingDeleteItem}
        isSaved={pendingDeleteItem ? isItemSaved?.(pendingDeleteItem) : false}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
