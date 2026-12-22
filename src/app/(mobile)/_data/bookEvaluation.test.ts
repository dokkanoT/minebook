import { describe, expect, test } from 'vitest';
import { calcTreasure } from '@/features/treasure/score';
import { evaluateBookPrice, type TreasureSource } from './bookEvaluation';

// 定価 1,000 円（税抜）= 税込 1,100 円の本
const book: TreasureSource = {
  originalPrice: 1000,
  reviewRating: 4,
  reviewCount: 50,
  releaseDate: '2010-01-01',
};

describe('evaluateBookPrice', () => {
  test('税込の定価より安ければ、税込の定価から割引率とお得額を出す', () => {
    expect(evaluateBookPrice(book, 1050)).toMatchObject({ discountPercent: 5, savings: 50 });
    expect(evaluateBookPrice(book, 550)).toMatchObject({ discountPercent: 50, savings: 550 });
  });

  test.each([1100, 1200])('税込の定価以上（%i 円）なら割引なし', (price) => {
    expect(evaluateBookPrice(book, price)).toMatchObject({ discountPercent: null, savings: null });
  });

  test.each([550, 1050, 1100, 1200])('点数とランクは calcTreasure のまま（%i 円）', (price) => {
    const { score, rank } = calcTreasure({
      listPrice: 1000,
      storePrice: price,
      reviewAverage: 4,
      reviewCount: 50,
      publishedDate: '2010-01-01',
    });
    expect(evaluateBookPrice(book, price)).toMatchObject({ score, rank });
  });

  test('定価が分からない本は割引なし', () => {
    expect(evaluateBookPrice({ ...book, originalPrice: 0 }, 300)).toMatchObject({
      discountPercent: null,
      savings: null,
    });
  });
});
