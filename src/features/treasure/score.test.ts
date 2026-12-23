import { describe, expect, test } from "vitest";

import {
  calcTreasure,
  listPriceWithTax,
  rankOf,
  rarityPoints,
  reviewPoints,
  type TreasureInput,
} from "./score";

// 発売からの年数の基準日。docs/treasure-score.md の試算は 2026 年で計算している
const NOW = new Date("2026-06-01T00:00:00Z");

describe("listPriceWithTax", () => {
  test.each([
    [1000, 1100],
    [590, 649],
    [555, 610], // 610.5 円は切り捨て
    [0, 0],
  ])("税抜 %i 円 → 税込 %i 円", (listPrice, expected) => {
    expect(listPriceWithTax(listPrice)).toBe(expected);
  });

  test("10% の計算と 1 円もずれない", () => {
    for (let price = 1; price <= 20_000; price++) {
      expect(listPriceWithTax(price)).toBe(Math.floor((price * 11) / 10));
    }
  });
});

describe("reviewPoints", () => {
  test("レビューがなければ ★3.5 扱いで 25 点", () => {
    expect(reviewPoints(null, null)).toBe(25);
    expect(reviewPoints(null, 0)).toBe(25);
    expect(reviewPoints(4.8, 0)).toBe(25);
  });

  test("件数が少ないうちは ★3.5 に寄せる", () => {
    // 1 件だけの ★5.0 は (5 + 5 × 3.5) ÷ 6 = 3.75 → 37.5 点
    expect(reviewPoints(5, 1)).toBeCloseTo(37.5);
  });

  test("件数が多ければ本当の平均に近づく", () => {
    expect(reviewPoints(5, 10_000)).toBeCloseTo(100, 0);
    expect(reviewPoints(4, 10_000)).toBeCloseTo(50, 0);
  });

  test("★3.0 以下は 0 点", () => {
    expect(reviewPoints(2, 10_000)).toBe(0);
  });
});

describe("rarityPoints", () => {
  test("情報がない本は 50 点", () => {
    expect(rarityPoints(null, null, NOW)).toBe(50);
  });

  test("レビューが少なく古い本ほど高い", () => {
    expect(rarityPoints(5, "1990-01-01", NOW)).toBe((60 + 100) / 2);
    expect(rarityPoints(5_000, "2024-01-01", NOW)).toBe(0);
  });

  test("読めない発売日は年数を 50 点として扱う", () => {
    expect(rarityPoints(null, "不明", NOW)).toBe(50);
  });
});

describe("rankOf", () => {
  test.each([
    [100, "S"],
    [65, "S"],
    [64, "A"],
    [50, "A"],
    [49, "B"],
    [35, "B"],
    [34, "C"],
    [20, "C"],
    [19, "D"],
    [0, "D"],
  ] as const)("%i 点は %s", (score, rank) => {
    expect(rankOf(score)).toBe(rank);
  });
});

// docs/treasure-score.md の「試算」の表。計算を変えたら表も直す
describe("calcTreasure：ドキュメントの試算どおりになる", () => {
  const book = (
    listPrice: number | null,
    storePrice: number,
    reviewAverage: number | null,
    reviewCount: number | null,
    publishedYear: number,
  ): TreasureInput => ({
    listPrice,
    storePrice,
    reviewAverage,
    reviewCount,
    publishedDate: `${publishedYear}-01-01`,
  });

  test.each([
    ["名作を大幅に安く", book(1500, 100, 4.5, 3, 1995), 58, 0.94, 70],
    ["重版中の古典文庫", book(500, 110, 4.2, 800, 1990), 59, 0.8, 64],
    ["人気作を 3 分の 1 で", book(2400, 800, 4.3, 120, 2012), 51, 0.7, 51],
    ["レビューも何もない無名の本を 110 円", book(1200, 110, null, null, 2000), 40, 0.92, 47],
    ["大ベストセラーを 110 円", book(1500, 110, 3.8, 5000, 2010), 34, 0.93, 41],
    ["絶版の名著がプレミア価格", book(2000, 4000, 4.6, 60, 1998), 93, 0, 41],
    ["定価不明の古い本", book(null, 300, null, null, 1985), 45, 0.5, 38],
    ["半額だが評価は低め", book(1000, 500, 3.2, 15, 2010), 26, 0.55, 23],
    ["新しめの本を少し安く", book(1800, 1500, 3.8, 40, 2023), 31, 0.24, 20],
    ["酷評本を 110 円", book(1500, 110, 2.1, 200, 2015), 13, 0.93, 16],
    ["税込で定価どおり", book(1000, 1100, 4.0, 50, 2024), 37, 0, 16],
  ])("%s", (_name, input, value, bargain, score) => {
    const result = calcTreasure(input, NOW);
    expect(Math.round(result.value)).toBe(value);
    expect(result.bargain).toBeCloseTo(bargain, 2);
    expect(result.score).toBe(score);
    expect(result.rank).toBe(rankOf(score));
  });
});

describe("calcTreasure：そのほか", () => {
  const base: TreasureInput = {
    listPrice: 1000,
    storePrice: 500,
    reviewAverage: 4,
    reviewCount: 50,
    publishedDate: "2010-01-01",
  };

  test("定価が 0 以下なら定価不明として扱う", () => {
    expect(calcTreasure({ ...base, listPrice: 0 }, NOW)).toEqual(
      calcTreasure({ ...base, listPrice: null }, NOW),
    );
  });

  test("プレミアの加点は定価の 2 倍で最大になる", () => {
    const twice = calcTreasure({ ...base, storePrice: 2200 }, NOW);
    const triple = calcTreasure({ ...base, storePrice: 3300 }, NOW);
    expect(triple.value).toBe(twice.value);
  });

  test("点数は 0〜100 の整数", () => {
    const best = calcTreasure(
      { listPrice: 100_000, storePrice: 1, reviewAverage: 5, reviewCount: 10_000, publishedDate: "1900-01-01" },
      NOW,
    );
    expect(Number.isInteger(best.score)).toBe(true);
    expect(best.score).toBeLessThanOrEqual(100);
    expect(best.score).toBeGreaterThanOrEqual(0);
  });
});
