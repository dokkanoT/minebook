import { calcTreasure, listPriceWithTax, type Rank } from '@/features/treasure/score';
import type { BookItem } from './types';

export type BookRank = Rank;

/** お宝度の計算に使う本の情報 */
export type TreasureSource = Pick<
  BookItem,
  'originalPrice' | 'reviewRating' | 'reviewCount' | 'releaseDate'
>;

export interface PriceEvaluationResult {
  rank: BookRank;
  /** お宝度（0〜100） */
  score: number;
  /** 税込の定価より安い場合のみ 0〜100 の整数。定価不明・定価以上は null */
  discountPercent: number | null;
  /** 税込の定価より安い場合のお得額（円）。定価不明・定価以上は null */
  savings: number | null;
}

/**
 * 本の情報と店頭価格から、お宝度（ランク）と割引率を計算する。
 * お宝度のルールは features/treasure/score.ts（docs/treasure-score.md）
 */
export function evaluateBookPrice(
  book: TreasureSource,
  shopPrice: number,
): PriceEvaluationResult {
  const { originalPrice } = book;
  const { rank, score } = calcTreasure({
    listPrice: originalPrice > 0 ? originalPrice : null,
    storePrice: shopPrice,
    reviewAverage: book.reviewRating ?? null,
    reviewCount: book.reviewCount ?? null,
    publishedDate: book.releaseDate ?? null,
  });

  // originalPrice は税抜、shopPrice は税込なので、税込の定価にそろえて比べる
  const listPrice = listPriceWithTax(originalPrice);
  if (originalPrice <= 0 || shopPrice >= listPrice) {
    return { rank, score, discountPercent: null, savings: null };
  }

  const discountRate = (listPrice - shopPrice) / listPrice;
  return {
    rank,
    score,
    discountPercent: Math.round(discountRate * 100),
    savings: listPrice - shopPrice,
  };
}

/**
 * お宝ランク別のバッジ配色
 * S: 青（ハイライト付き） / A: 金（黄） / B: オレンジ / C: 緑 / D: 水色
 */
export const RANK_BADGE_BG: Record<BookRank, string> = {
  S: 'bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-700 text-white ring-1 ring-sky-300/90 shadow-xs',
  A: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 ring-1 ring-amber-500/60 shadow-2xs',
  B: 'bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 text-white ring-1 ring-orange-600/50 shadow-2xs',
  C: 'bg-gradient-to-br from-green-500 to-emerald-600 text-white ring-1 ring-emerald-700/40 shadow-2xs',
  D: 'bg-gradient-to-b from-sky-300 to-sky-400 text-sky-950 ring-1 ring-sky-500/50 shadow-2xs',
};
