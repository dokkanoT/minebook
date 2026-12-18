import { describe, expect, test } from "vitest";

import { parsePublishedDate, pickPublishedDate } from "./published-date";

const month = (date: string) => ({ date, precision: "month" as const });
const year = (date: string) => ({ date, precision: "year" as const });

describe("parsePublishedDate", () => {
  test.each([
    // openBD の pubdate
    ["20120615", month("2012-06-01")],
    ["201206", month("2012-06-01")],
    ["2012-06", month("2012-06-01")],
    ["2012", year("2012-01-01")],
    // 楽天ブックスの salesDate
    ["2012年06月15日頃", month("2012-06-01")],
    ["2012年06月", month("2012-06-01")],
    ["2012年", year("2012-01-01")],
    // そのほかの区切り
    ["2012/6/15", month("2012-06-01")],
    [" 20120615 ", month("2012-06-01")],
  ])("%s → %o", (raw, expected) => {
    expect(parsePublishedDate(raw)).toEqual(expected);
  });

  test("日は使わず、いつも 1 日にする", () => {
    expect(parsePublishedDate("20121231")?.date).toBe("2012-12-01");
  });

  test.each([null, undefined, "", "不明", "12年"])("読めない値（%o）は null", (raw) => {
    expect(parsePublishedDate(raw)).toBeNull();
  });

  test.each(["201213", "2012年13月", "201200", "1799年"])(
    "ありえない年・月（%s）は null",
    (raw) => {
      expect(parsePublishedDate(raw)).toBeNull();
    },
  );
});

describe("pickPublishedDate", () => {
  test("両方あれば openBD を使う", () => {
    expect(pickPublishedDate(month("2012-06-01"), month("2012-07-01"))).toEqual(
      month("2012-06-01"),
    );
  });

  test("openBD が年まで、楽天が月までなら楽天を使う", () => {
    expect(pickPublishedDate(year("2012-01-01"), month("2012-06-01"))).toEqual(
      month("2012-06-01"),
    );
  });

  test("楽天も年までなら openBD を使う", () => {
    expect(pickPublishedDate(year("2012-01-01"), year("2013-01-01"))).toEqual(
      year("2012-01-01"),
    );
  });

  test("片方しかなければそれを使う", () => {
    expect(pickPublishedDate(null, month("2012-06-01"))).toEqual(month("2012-06-01"));
    expect(pickPublishedDate(year("2012-01-01"), undefined)).toEqual(year("2012-01-01"));
  });

  test("どちらもなければ null", () => {
    expect(pickPublishedDate(null, null)).toBeNull();
    expect(pickPublishedDate(undefined, undefined)).toBeNull();
  });
});
