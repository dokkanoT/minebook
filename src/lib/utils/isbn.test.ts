import { describe, expect, test } from "vitest";

import { normalizeIsbn } from "./isbn";

describe("normalizeIsbn", () => {
  test("ISBN-13 はそのまま返す", () => {
    expect(normalizeIsbn("9784101010014")).toBe("9784101010014");
  });

  test("ハイフンと空白を取り除く", () => {
    expect(normalizeIsbn("978-4-10-101001-4")).toBe("9784101010014");
    expect(normalizeIsbn(" 978 4101010014 ")).toBe("9784101010014");
  });

  test("ISBN-10 を ISBN-13 に直す", () => {
    expect(normalizeIsbn("4101010013")).toBe("9784101010014");
    expect(normalizeIsbn("4-10-101001-3")).toBe("9784101010014");
  });

  test("ISBN-10 のチェック数字 X（小文字も）を扱える", () => {
    expect(normalizeIsbn("080442957X")).toBe("9780804429573");
    expect(normalizeIsbn("080442957x")).toBe("9780804429573");
  });

  test("979 で始まる ISBN-13 も受け付ける", () => {
    expect(normalizeIsbn("9791090636071")).toBe("9791090636071");
  });

  test("チェック数字が合わなければ null", () => {
    expect(normalizeIsbn("9784101010015")).toBeNull();
    expect(normalizeIsbn("4101010014")).toBeNull();
  });

  test("ISBN の形でなければ null", () => {
    expect(normalizeIsbn("")).toBeNull();
    expect(normalizeIsbn("abc")).toBeNull();
    expect(normalizeIsbn("123456789")).toBeNull(); // 9 桁
    expect(normalizeIsbn("9774101010014")).toBeNull(); // 978・979 以外で始まる
    expect(normalizeIsbn("97841010100140")).toBeNull(); // 14 桁
    expect(normalizeIsbn("X801010013")).toBeNull(); // X が末尾以外
  });
});
