'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  Clock,
  Bookmark,
  ShoppingCart,
  PenLine,
  Ban,
  AlertTriangle,
} from 'lucide-react';
import { listPriceWithTax } from '@/features/treasure/score';
import type { BookItem, FlagType, SheetState } from '../../_data/types';
import { evaluateBookPrice } from '../../_data/bookEvaluation';
import { BookCover } from './BookCover';
import { PriceInputSection } from './PriceInputSection';
import { FlagDropdown } from './FlagDropdown';
import { ReviewCard } from './ReviewCard';
import { TreasureRankBadge } from './TreasureRankBadge';

interface BookBottomSheetProps {
  sheetState: SheetState;
  selectedBook: BookItem | null;
  saveError?: string | null;
  readOnly?: boolean;
  onClose: () => void;
  onSetSheetState: (state: SheetState | ((prev: SheetState) => SheetState)) => void;
  onEvaluate?: (price: number) => void;
  onSetFlag?: (flag: FlagType) => void;
}

const READONLY_FLAG_BADGE: Record<
  Exclude<FlagType, 'none'>,
  { label: string; className: string; icon: 'cart' | 'clock' | 'ban' }
> = {
  purchased: {
    label: '購入済',
    className: 'text-emerald-800 bg-emerald-100 border-emerald-300',
    icon: 'cart',
  },
  pending: {
    label: '保留中',
    className: 'text-amber-800 bg-amber-100 border-amber-300',
    icon: 'clock',
  },
  skip: {
    label: '見送り',
    className: 'text-gray-600 bg-gray-100 border-gray-300',
    icon: 'ban',
  },
};

export function BookBottomSheet({
  sheetState,
  selectedBook,
  saveError,
  readOnly = false,
  onClose,
  onSetSheetState,
  onEvaluate,
  onSetFlag,
}: BookBottomSheetProps) {
  const [prevBookId, setPrevBookId] = useState<string | undefined>(selectedBook?.id);
  const [isInputtingPrice, setIsInputtingPrice] = useState(false);
  const [priceInputValue, setPriceInputValue] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const evalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const updateScrollHint = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
  }, []);

  // 本が切り替わったときやシートが閉じたときはスクロール位置を先頭に戻す
  const isClosed = sheetState === 'closed';
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
  }, [selectedBook?.id, isClosed]);

  // 表示内容やシート高さが変わるたびに「下に続きがあるか」を再計測する
  useEffect(() => {
    if (sheetState === 'closed') return;
    const el = scrollRef.current;
    if (!el) return;

    const rafId = requestAnimationFrame(updateScrollHint);
    const observer = new ResizeObserver(updateScrollHint);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [
    sheetState,
    selectedBook?.id,
    selectedBook?.isEvaluated,
    isInputtingPrice,
    justEvaluated,
    updateScrollHint,
  ]);

  // 別の本に切り替わったとき、またはシートが閉じられたときは前回の入力・バナー状態をリセットする
  if (
    prevBookId !== selectedBook?.id ||
    (sheetState === 'closed' &&
      (isInputtingPrice ||
        priceInputValue ||
        justEvaluated ||
        isDraggingSheet ||
        dragOffsetY !== 0))
  ) {
    if (prevBookId !== selectedBook?.id) {
      setPrevBookId(selectedBook?.id);
    }
    if (isInputtingPrice) setIsInputtingPrice(false);
    if (priceInputValue) setPriceInputValue('');
    if (justEvaluated) setJustEvaluated(false);
    if (isDraggingSheet) setIsDraggingSheet(false);
    if (dragOffsetY !== 0) setDragOffsetY(0);
  }

  // ドラッグ・スワイプ操作用（つまみバー＋ヘッダー余白・下部ヒント欄から反応させる）
  const dragStartY = useRef<number | null>(null);
  const dragStartTime = useRef<number>(0);
  const dragPointerId = useRef<number | null>(null);
  const isDragging = useRef<boolean>(false);

  const resetDrag = () => {
    dragStartY.current = null;
    dragPointerId.current = null;
    isDragging.current = false;
    setIsDraggingSheet(false);
    setDragOffsetY(0);
  };

  const handleClose = () => {
    if (evalTimerRef.current) {
      clearTimeout(evalTimerRef.current);
      evalTimerRef.current = null;
    }
    resetDrag();
    setIsInputtingPrice(false);
    setPriceInputValue('');
    setJustEvaluated(false);
    onClose();
  };

  const isInteractiveTarget = (target: EventTarget | null) =>
    target instanceof Element &&
    Boolean(
      target.closest('button, a, input, select, textarea, [data-no-sheet-drag]'),
    );

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isInteractiveTarget(e.target)) return;

    dragStartY.current = e.clientY;
    dragStartTime.current = performance.now();
    dragPointerId.current = e.pointerId;
    isDragging.current = false;
    setIsDraggingSheet(true);
    setDragOffsetY(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (dragStartY.current === null || dragPointerId.current !== e.pointerId) {
      return;
    }
    const rawDeltaY = e.clientY - dragStartY.current;
    if (Math.abs(rawDeltaY) > 6) {
      isDragging.current = true;
    }

    if (rawDeltaY >= 0) {
      setDragOffsetY(Math.min(rawDeltaY, 240));
    } else {
      // 上方向へのドラッグは軽い抵抗を付けつつ指の動きに追従させる
      const resistance = sheetState === 'full' ? 0.15 : 0.35;
      const limit = sheetState === 'full' ? -18 : -56;
      setDragOffsetY(Math.max(rawDeltaY * resistance, limit));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (dragStartY.current === null || dragPointerId.current !== e.pointerId) {
      return;
    }
    const diffY = dragStartY.current - e.clientY;
    const elapsedMs = Math.max(1, performance.now() - dragStartTime.current);
    const velocity = Math.abs(diffY) / elapsedMs;

    const swipeDistancePx = 28;
    const flickMinPx = 14;
    const flickVelocity = 0.3;

    const isSwipeUp =
      diffY > swipeDistancePx ||
      (diffY > flickMinPx && velocity > flickVelocity);
    const isSwipeDown =
      diffY < -swipeDistancePx ||
      (diffY < -flickMinPx && velocity > flickVelocity);

    if (!isDragging.current) {
      onSetSheetState((prev) => (prev === 'half' ? 'full' : 'half'));
    } else if (isSwipeUp) {
      onSetSheetState('full');
    } else if (isSwipeDown) {
      if (sheetState === 'full') {
        onSetSheetState('half');
      } else {
        handleClose();
      }
    }

    resetDrag();
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLElement>) => {
    if (dragPointerId.current === e.pointerId) {
      resetDrag();
    }
  };

  const handleExecuteEvaluation = (price: number) => {
    onEvaluate?.(price);
    setIsInputtingPrice(false);
    setPriceInputValue('');
    setJustEvaluated(true);

    // 判定結果バナー・価格・ランクが上部に見えるよう強制的に先頭へ戻す
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
        updateScrollHint();
      }
    });

    if (evalTimerRef.current) {
      clearTimeout(evalTimerRef.current);
    }
    evalTimerRef.current = setTimeout(() => {
      setJustEvaluated(false);
      evalTimerRef.current = null;
    }, 3000);
  };

  const evaluation = selectedBook
    ? evaluateBookPrice(selectedBook, selectedBook.shopPrice)
    : null;
  const activeRank = selectedBook?.rank ?? evaluation?.rank ?? 'B';
  const activeScore = selectedBook?.isEvaluated
    ? (selectedBook.treasureScore ?? evaluation?.score)
    : undefined;

  return (
    <>
      {/* 背景オーバーレイ */}
      {sheetState !== 'closed' && (
        <div
          onClick={handleClose}
          className="absolute inset-0 bg-black/40 z-40 transition-opacity duration-300 ease-out cursor-pointer"
        />
      )}

      {/* シート本体 */}
      <div
        style={
          dragOffsetY !== 0
            ? { transform: `translateY(${dragOffsetY}px)` }
            : undefined
        }
        className={`absolute bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl shadow-2xl border-t border-gray-200 flex flex-col ${
          isDraggingSheet
            ? 'transition-none'
            : 'transition-all duration-300 ease-out'
        } ${
          sheetState === 'closed'
            ? 'translate-y-full pointer-events-none invisible max-h-[min(64%,460px)]'
            : sheetState === 'full'
              ? 'translate-y-0 pointer-events-auto visible max-h-[92%]'
              : isInputtingPrice
                ? 'translate-y-0 pointer-events-auto visible max-h-[min(85%,580px)]'
                : 'translate-y-0 pointer-events-auto visible max-h-[min(64%,460px)]'
        }`}
      >
        {/* スワイプ当たり判定エリア（つまみバー＋ヘッダー全体） */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
        >
          {/* つまみバー */}
          <div className="w-full pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1 bg-gray-300 rounded-full" />
          </div>

          {/* ヘッダー */}
          <div className="px-5 pt-1.5 pb-2.5 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900 tracking-tight">本詳細</h2>

            <div className="flex items-center gap-1.5" data-no-sheet-drag="true">
              {readOnly ? (
                selectedBook?.flag &&
                selectedBook.flag !== 'none' && (() => {
                  const badge = READONLY_FLAG_BADGE[selectedBook.flag];
                  return (
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                    >
                      {badge.icon === 'cart' ? (
                        <ShoppingCart className="w-3 h-3" />
                      ) : badge.icon === 'clock' ? (
                        <Clock className="w-3 h-3" />
                      ) : (
                        <Ban className="w-3 h-3" />
                      )}
                      {badge.label}
                    </span>
                  );
                })()
              ) : (
                /* フラグメニュー */
                <FlagDropdown
                  currentFlag={selectedBook?.flag}
                  onSelectFlag={(flag) => onSetFlag?.(flag)}
                />
              )}

              {/* 展開/縮小ボタン */}
              <button
                type="button"
                onClick={() =>
                  onSetSheetState((prev) => (prev === 'half' ? 'full' : 'half'))
                }
                className="p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors active:scale-95"
                title={sheetState === 'half' ? '全画面表示' : '半画面表示'}
              >
                {sheetState === 'half' ? (
                  <ChevronUp className="w-5 h-5 stroke-[2.2]" />
                ) : (
                  <ChevronDown className="w-5 h-5 stroke-[2.2]" />
                )}
              </button>

              {/* 閉じるボタン */}
              <button
                type="button"
                onClick={handleClose}
                className="p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors active:scale-95"
                title="閉じる"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>
          </div>
        </div>

        {selectedBook && (
          <>
            {/* スクロールコンテンツ */}
            <div className="relative flex-auto min-h-0 flex flex-col">
              <div
                ref={scrollRef}
                onScroll={updateScrollHint}
                className="flex-auto overflow-y-auto min-h-0 px-5 pb-6"
              >
                {/* 二重買い防止アラート（スキャン前から購入済で登録されていた本） */}
                {selectedBook.alreadyPurchased && (
                  <div
                    role="alert"
                    className="mb-3 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs text-rose-900 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="leading-snug">
                      <p className="font-bold">すでに持っている本です（購入済）</p>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        二重買いにご注意ください
                        {selectedBook.alreadyPurchasedDate
                          ? `（${selectedBook.alreadyPurchasedDate} 登録）`
                          : ''}
                      </p>
                    </div>
                  </div>
                )}

                {/* 書影 & タイトル & 著者 */}
                <div className="flex gap-4 items-start">
                  <BookCover
                    coverUrl={selectedBook.coverUrl}
                    title={selectedBook.title}
                    size="lg"
                  />

                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-gray-900 leading-snug">
                      {selectedBook.title}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1.5 font-normal">
                      {selectedBook.author}
                    </p>
                  </div>
                </div>

                {/* 発売日 & 出版社 */}
                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex items-center">
                    <span className="w-16 text-gray-400 shrink-0 font-normal">発売日</span>
                    <span className="text-gray-900 font-medium">
                      {selectedBook.publishedDate || selectedBook.publishedYear || '情報なし'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <span className="w-16 text-gray-400 shrink-0 font-normal">出版社</span>
                    <span className="text-gray-900 font-medium">
                      {selectedBook.publisher || '情報なし'}
                    </span>
                  </div>
                </div>

                {/* 判定完了バナー */}
                {justEvaluated && (
                  <div className="mt-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-between shadow-md animate-pulse">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-yellow-200" />
                      <span>
                        お宝判定完了！ RANK {activeRank}
                        {activeScore != null ? `（${activeScore}点）` : ''} 獲得 🎉
                      </span>
                    </div>
                    {evaluation?.discountPercent !== null && (
                      <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-black">
                        {evaluation?.discountPercent}% OFF
                      </span>
                    )}
                  </div>
                )}

                {/* 価格行 */}
                <div className="mt-3.5 flex items-center justify-between gap-2">
                  {selectedBook.isEvaluated ? (
                    <>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-xl font-black text-rose-600">
                          ¥{selectedBook.shopPrice.toLocaleString()}
                        </span>
                        {selectedBook.originalPrice > 0 ? (
                          <>
                            {/* 店頭価格（税込）と並べて比べるので、定価も税込で出す */}
                            <span className="text-xs text-gray-400 line-through">
                              定価 ¥{listPriceWithTax(selectedBook.originalPrice).toLocaleString()}（税込）
                            </span>
                            {evaluation?.discountPercent !== null && (
                              <span className="text-[10px] font-bold text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded">
                                {evaluation?.discountPercent}% OFF
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">定価情報なし</span>
                        )}
                      </div>
                      <TreasureRankBadge rank={activeRank} score={activeScore} />
                    </>
                  ) : (
                    <>
                      {readOnly ? (
                        <span className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-500" />
                          <span>店頭価格 未入力</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIsInputtingPrice(true);
                            setPriceInputValue('');
                          }}
                          className="bg-[#FEF5E7] hover:bg-[#FDF0D9] active:scale-95 text-[#9A6218] text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 border border-amber-300/80 transition-all cursor-pointer shadow-2xs"
                          title="店頭価格を入力"
                        >
                          <PenLine className="w-3.5 h-3.5 text-[#9A6218]" />
                          <span>店頭価格 未入力</span>
                          <span className="text-[10px] bg-[#9A6218] text-white px-1.5 py-0.5 rounded font-normal">
                            入力する
                          </span>
                        </button>
                      )}
                      <span className="text-xs text-gray-400">
                        {selectedBook.originalPrice > 0
                          ? `定価 ¥${selectedBook.originalPrice.toLocaleString()}（税抜）`
                          : '定価情報なし'}
                      </span>
                    </>
                  )}
                </div>

                {/* ネットの評判カード */}
                <ReviewCard
                  rating={selectedBook.reviewRating}
                  count={selectedBook.reviewCount}
                  source={selectedBook.reviewSource}
                  snippet={selectedBook.reviewSnippet}
                />

                {/* あらすじ・概要 */}
                {selectedBook.description && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-bold text-gray-700">あらすじ・概要</h4>
                      {sheetState === 'half' && (
                        <button
                          type="button"
                          onClick={() => onSetSheetState('full')}
                          className="text-[11px] font-medium text-[#9E6219] hover:underline cursor-pointer"
                        >
                          続きを読む
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-100">
                      {selectedBook.description}
                    </p>
                  </div>
                )}

                {/* 詳細データ（半画面でも下に続きとしてフェード表示し、全画面・スクロールで全体を確認可能） */}
                <div className="mt-4 space-y-4">
                  <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/50">
                    <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                      <Bookmark className="w-4 h-4 text-amber-600" />
                      発掘データ詳細
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="col-span-2 bg-white p-2 rounded-lg border border-gray-200 flex items-center justify-between gap-2">
                        <span className="text-gray-400 text-[10px]">ISBNコード</span>
                        <span className="font-bold text-gray-800">{selectedBook.isbn}</span>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-gray-200">
                        <span className="text-gray-400 block text-[10px]">状態</span>
                        {selectedBook.isEvaluated ? (
                          <span className="font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 評価済み
                          </span>
                        ) : (
                          <span className="font-bold text-amber-700 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> 価格未入力
                          </span>
                        )}
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-gray-200">
                        <span className="text-gray-400 block text-[10px]">スキャン日時</span>
                        <span className="font-bold text-gray-800">
                          {selectedBook.scanDate}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 下にまだ内容があることを示すぼかし＋フェードオーバーレイ */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/65 to-transparent backdrop-blur-[4px] transition-opacity duration-200 [mask-image:linear-gradient(to_top,black_35%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_top,black_35%,transparent_100%)] ${
                  hasMoreBelow ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>

            {/* 下部固定エリア（価格入力 ⇔ ボタン切り替え） */}
            {!readOnly ? (
              <div className="px-5 pt-2.5 pb-2 bg-white border-t border-gray-100 shrink-0">
                {saveError && (
                  <p
                    role="alert"
                    className="mb-2 text-[11px] text-rose-600 font-medium bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5"
                  >
                    ⚠️ {saveError}
                  </p>
                )}

                {isInputtingPrice ? (
                  <PriceInputSection
                    book={selectedBook}
                    value={priceInputValue}
                    onChange={setPriceInputValue}
                    onCancel={() => setIsInputtingPrice(false)}
                    onEvaluate={handleExecuteEvaluation}
                  />
                ) : (
                  <div>
                    {selectedBook.isEvaluated ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSetFlag?.('purchased');
                              handleClose();
                            }}
                            className="flex-1 py-3 bg-neutral-900 hover:bg-neutral-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ShoppingCart className="w-4 h-4 text-emerald-400" />
                            購入済にして保存
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsInputtingPrice(true);
                              setPriceInputValue(String(selectedBook.shopPrice || ''));
                            }}
                            className="px-4 py-3 bg-[#FEF5E7] hover:bg-amber-100/70 text-[#9E6219] font-bold text-xs rounded-xl border border-amber-200/60 transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            再判定
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setIsInputtingPrice(true);
                            setPriceInputValue('');
                          }}
                          className="w-full py-3.5 bg-[#9E6219] hover:bg-[#8A5414] active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <PenLine className="w-4 h-4 stroke-[2.2]" />
                          店頭価格を入力
                        </button>
                        <div
                          onPointerDown={handlePointerDown}
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          onPointerCancel={handlePointerCancel}
                          className="pt-2 pb-1 touch-none select-none cursor-grab active:cursor-grabbing"
                        >
                          <p className="text-[11px] text-gray-400 text-center font-normal">
                            上にスワイプして、あらすじの続き・詳細を確認
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ホームインジケーター */}
                <div className="hidden md:block w-28 h-1 bg-black rounded-full mx-auto mt-2 mb-0.5" />
              </div>
            ) : (
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                className="px-5 pt-2 pb-2 bg-white border-t border-gray-100 shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
              >
                <p className="text-[11px] text-gray-400 text-center font-normal">
                  {sheetState === 'full'
                    ? '下にスワイプして半画面に戻す'
                    : hasMoreBelow
                      ? '上にスワイプして詳細を確認'
                      : '下にスワイプして閉じる'}
                </p>
                {/* ホームインジケーター */}
                <div className="hidden md:block w-28 h-1 bg-black rounded-full mx-auto mt-2 mb-0.5" />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
