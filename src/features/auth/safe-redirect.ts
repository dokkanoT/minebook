// 判定にだけ使う仮のサイト。next が別のサイトを指していれば、origin がこれと変わる
const BASE = "http://minebook.invalid";

/**
 * ログイン後の移動先を、自サイト内のパスだけに限る（オープンリダイレクト対策）。
 * 文字の並びだけでは「/\example.com」や「/.//example.com」のような書き方を見落とすので、
 * ブラウザと同じ方法で URL として読んだ結果で判定する
 */
export function safeRedirectPath(next: unknown) {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  if (!URL.canParse(next, BASE)) return "/";

  const url = new URL(next, BASE);
  if (url.origin !== BASE) return "/";
  // 「/.//example.com」は読んだ後のパスが「//example.com」になり、外部サイトとして開かれる
  if (url.pathname.startsWith("//")) return "/";
  return url.pathname + url.search + url.hash;
}
