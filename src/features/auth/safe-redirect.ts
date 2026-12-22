// オープンリダイレクト対策: 自サイト内の相対パスだけ許可
export function safeRedirectPath(next: unknown) {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//")) return "/";
  // ブラウザは "/\example.com" や途中にタブが入った "//" も外部サイトとして開く
  if (/[\\\t\n\r]/.test(next)) return "/";
  return next;
}
