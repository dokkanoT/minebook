"use client";

import { type CSSProperties, useEffect } from "react";

type GlobalErrorProps = { error: unknown; retry: () => void };

// ほかの error.tsx で受け止められなかったエラーの画面。ルートの layout.tsx の代わりに表示される。
// globals.css（Tailwind）は読み込まれないので、style で書く
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // サーバーのログと照らし合わせるための番号。ブラウザで起きたエラーにはない
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <html lang="ja">
      <body style={styles.body}>
        <title>エラーが発生しました | MineBook</title>
        <main style={styles.card}>
          <div role="alert">
            <h1 style={styles.heading}>エラーが発生しました</h1>
            <p style={styles.text}>
              一時的な問題の可能性があります。
              <br />
              もう一度お試しください。
            </p>
          </div>
          {digest && <p style={styles.digest}>エラーコード: {digest}</p>}
          <button type="button" onClick={() => retry()} style={styles.button}>
            もう一度試す
          </button>
          {/* 壊れた状態を残さないよう、Link ではなく普通のリンクでページごと読み直す */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={styles.link}>
            MineBook のトップへ
          </a>
        </main>
      </body>
    </html>
  );
}

const styles = {
  body: {
    margin: 0,
    minHeight: "100vh",
    padding: 16,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
    color: "#171717",
    fontFamily: "Arial, Helvetica, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    boxSizing: "border-box",
    padding: 32,
    border: "1px solid #e5e7eb",
    borderRadius: 24,
    backgroundColor: "#ffffff",
    textAlign: "center",
  },
  heading: { margin: 0, fontSize: 20, fontWeight: 900 },
  text: { margin: "8px 0 0", fontSize: 14, lineHeight: 1.6, color: "#4b5563" },
  digest: { margin: "12px 0 0", fontSize: 12, fontFamily: "monospace", color: "#6b7280" },
  button: {
    display: "block",
    width: "100%",
    marginTop: 24,
    padding: "12px 16px",
    border: "none",
    borderRadius: 12,
    backgroundColor: "#171717",
    color: "#ffffff",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  },
  link: { display: "inline-block", marginTop: 16, padding: 8, fontSize: 14, color: "#9E6219" },
} satisfies Record<string, CSSProperties>;
