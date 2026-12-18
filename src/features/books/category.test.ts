import { describe, expect, test } from "vitest";

import { categoryFromRakutenGenre, RAKUTEN_BOOK_GENRES, SKIP } from "./category";

describe("categoryFromRakutenGenre", () => {
  test.each([
    ["001001", "comic"],
    ["001004", "novel"],
    ["001017", "light_novel"],
    ["001028", "science"],
  ])("%s → %s", (genreId, category) => {
    expect(categoryFromRakutenGenre(genreId)).toBe(category);
  });

  test("下のジャンル（9 桁以上）でも、上 6 桁で決める", () => {
    expect(categoryFromRakutenGenre("001004008")).toBe("novel");
    expect(categoryFromRakutenGenre("001004008003")).toBe("novel");
  });

  test("下のジャンルで内容が分かれるもの（BL・TL）は 9 桁で決める", () => {
    expect(categoryFromRakutenGenre("001021001")).toBe("novel");
    expect(categoryFromRakutenGenre("001021002005")).toBe("comic");
    expect(categoryFromRakutenGenre("001029002")).toBe("comic");
  });

  test("複数のジャンルは前から順に見る", () => {
    expect(categoryFromRakutenGenre("001004/001001")).toBe("novel");
    expect(categoryFromRakutenGenre("001001/001004")).toBe("comic");
  });

  test("文庫・新書などの判型のジャンルは飛ばして、ほかのジャンルを使う", () => {
    expect(categoryFromRakutenGenre("001019001/001004008")).toBe("novel");
    expect(categoryFromRakutenGenre("001020/001006")).toBe("business");
  });

  test("判型のジャンルしかなければ、内容が分からないので null", () => {
    expect(categoryFromRakutenGenre("001019001")).toBeNull();
    expect(categoryFromRakutenGenre("001019/001020/001025")).toBeNull();
  });

  test("合うカテゴリーがない内容のジャンルは「その他」", () => {
    expect(categoryFromRakutenGenre("001026")).toBe("other");
    expect(categoryFromRakutenGenre("001019/001027")).toBe("other");
    // BL の、小説・コミック以外の下のジャンル
    expect(categoryFromRakutenGenre("001021003")).toBe("other");
  });

  test("対応表にないジャンルも「その他」", () => {
    expect(categoryFromRakutenGenre("001099")).toBe("other");
  });

  test("空白は取り除き、本（001）以外のジャンルは無視する", () => {
    expect(categoryFromRakutenGenre(" 001019 / 001004 ")).toBe("novel");
    expect(categoryFromRakutenGenre("002001/001001")).toBe("comic");
    expect(categoryFromRakutenGenre("002001")).toBeNull();
  });

  test("ジャンルがなければ null", () => {
    expect(categoryFromRakutenGenre(null)).toBeNull();
    expect(categoryFromRakutenGenre("")).toBeNull();
  });
});

describe("RAKUTEN_BOOK_GENRES", () => {
  // DB の categories にある slug（supabase/migrations の初期データ）
  const SLUGS = [
    "novel",
    "light_novel",
    "comic",
    "business",
    "computer",
    "science",
    "humanities",
    "hobby",
    "lifestyle",
    "study",
    "kids",
    "other",
  ];

  test("対応先はどれも DB にあるカテゴリー", () => {
    for (const [id, rule] of Object.entries(RAKUTEN_BOOK_GENRES)) {
      if (rule.category !== null && rule.category !== SKIP) {
        expect(SLUGS, id).toContain(rule.category);
      }
      for (const [childId, child] of Object.entries(rule.children ?? {})) {
        expect(childId.startsWith(id), childId).toBe(true);
        expect(SLUGS, childId).toContain(child.category);
      }
    }
  });
});
