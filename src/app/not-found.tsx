import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ページが見つかりません | MineBook",
};

// 存在しない URL と、notFound() を呼んだときの 404 画面。
// すべてのページに一緒に送られるので、Client Component（アイコンなど）を import しない
export default function NotFound() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-neutral-100 p-4 sm:p-6">
      <div className="w-full max-w-[420px] rounded-3xl border border-gray-200 bg-white p-6 text-center text-gray-900 shadow-xl sm:p-8">
        <p className="text-4xl font-black tracking-tight text-[#9E6219]">404</p>
        <h1 className="mt-3 text-xl font-black tracking-tight">ページが見つかりません</h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          URL が間違っているか、
          <br />
          ページがなくなった可能性があります。
        </p>
        {/* 「/」は src/proxy.ts が振り分ける（スマホ → /home、PC → /dashboard、未ログイン → /login） */}
        <Link
          href="/"
          className="mt-6 block w-full rounded-xl bg-neutral-900 px-4 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-neutral-800"
        >
          MineBook のトップへ
        </Link>
      </div>
    </main>
  );
}
