import { describe, expect, test } from "vitest";

import { safeRedirectPath } from "./safe-redirect";

describe("safeRedirectPath", () => {
  test.each(["/", "/home", "/dashboard/bookshelf", "/scan?isbn=9784101010014", "/home?back=//x"])(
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

  test.each(["https://evil.example", "home", "", null, undefined, 1])(
    "/ で始まらない値は / にする: %j",
    (value) => {
      expect(safeRedirectPath(value)).toBe("/");
    },
  );
});
