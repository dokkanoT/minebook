import { describe, expect, test } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  test.each(["/", "/home", "/dashboard/bookshelf", "/scan?isbn=9784101010014", "/home?back=//x", "/home#list"])(
    "自サイト内のパスはそのまま返す: %j",
    (path) => {
      expect(safeRedirectPath(path)).toBe(path);
    },
  );

  // ブラウザは \ を / と同じに扱い、タブや改行を取り除くので、どれも //evil.example と同じになる
  test.each(["//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example"])(
    "外部サイトへ移動する書き方は / にする: %j",
    (path) => {
      expect(safeRedirectPath(path)).toBe("/");
    },
  );

  // 「.」や「..」（%2e も同じ）は URL として読むと消えるので、どれもパスが //evil.example になる
  test.each(["/.//evil.example", "/..//evil.example", "/%2e//evil.example", "/a/..//evil.example"])(
    "読んだ後に // で始まる書き方は / にする: %j",
    (path) => {
      expect(safeRedirectPath(path)).toBe("/");
    },
  );

  test("URL として読めない値は / にする", () => {
    expect(safeRedirectPath("//")).toBe("/");
  });

  test.each(["https://evil.example", "home", "", null, undefined, 1])(
    "/ で始まらない値は / にする: %j",
    (value) => {
      expect(safeRedirectPath(value)).toBe("/");
    },
  );
});
