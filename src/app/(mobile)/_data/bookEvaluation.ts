import { calcRank, type Rank } from './rank';

export type BookRank = Rank;

export interface PriceEvaluationResult {
  rank: BookRank;
  treasureScore?: number;
  /** 定価より安い場合のみ 0〜100 の整数。定価不明・定価以上は null */
  discountPercent: number | null;
  /** 定価より安い場合のお得額（円）。定価不明・定価以上は null */
  savings: number | null;
}

/**
 * 定価と店頭価格からランク（mainのcalcRank準拠）と割引率を計算する
 */
export function evaluateBookPrice(
  originalPrice: number,
  shopPrice: number,
): PriceEvaluationResult {
  const rank = calcRank(originalPrice, shopPrice);

  if (originalPrice <= 0 || shopPrice >= originalPrice) {
    return {
      rank,
      discountPercent: null,
      savings: null,
    };
  }

  const discountRate = (originalPrice - shopPrice) / originalPrice;
  return {
    rank,
    discountPercent: Math.round(discountRate * 100),
    savings: originalPrice - shopPrice,
  };
}

/**
 * お宝ランク別のバッジ配色（妖怪ウォッチ2のランクカラー準拠）
 * S: 金 / A: オレンジ / B: 赤 / C: 緑 / D: 水色
 */
export const RANK_BADGE_BG: Record<BookRank, string> = {
  S: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 text-amber-950 ring-1 ring-amber-500/50',
  A: 'bg-orange-500 text-white',
  B: 'bg-red-600 text-white',
  C: 'bg-emerald-600 text-white',
  D: 'bg-sky-500 text-white',
};
