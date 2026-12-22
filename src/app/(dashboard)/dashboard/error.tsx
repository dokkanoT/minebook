"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

type DashboardErrorProps = {
  error: unknown;
  retry: () => void;
};

// 同じ階層の layout は維持されるため、ナビゲーションは引き続き表示される。
export default function DashboardError({ error, retry }: DashboardErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <section className="flex min-h-[50vh] items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <div role="alert">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-rose-200 bg-rose-50">
            <AlertTriangle className="h-6 w-6 text-rose-600" aria-hidden />
          </div>
          <h1 className="text-lg font-bold text-neutral-900">
            画面の表示中にエラーが発生しました
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            一時的な問題の可能性があります。もう一度お試しください。
          </p>
          {digest && (
            <p className="mt-3 break-all font-mono text-xs text-neutral-500">
              エラーコード: {digest}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={retry}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-[5px] bg-neutral-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600 focus-visible:ring-offset-2"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          もう一度試す
        </button>
      </div>
    </section>
  );
}