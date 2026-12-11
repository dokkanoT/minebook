'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, BookOpen, RotateCcw } from 'lucide-react';

interface MobileErrorProps {
  error: unknown;
  retry: () => void;
}

/**
 * スマホ画面（/home・/scan）用のエラーバウンダリ。
 * 同じ階層の layout.tsx は包まないため、下部の BottomNav を残したまま表示される。
 */
export default function MobileError({ error, retry }: MobileErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof error.digest === 'string'
      ? error.digest
      : null;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white">
      <header className="px-5 py-4 border-b border-gray-200 flex items-center gap-2.5 bg-white shrink-0">
        <BookOpen className="w-6 h-6 stroke-[2.2]" />
        <span className="text-xl font-bold tracking-tight">MineBook</span>
      </header>

      <div
        role="alert"
        className="flex-1 flex flex-col items-center justify-center px-6 py-8 text-center overflow-y-auto"
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4 shrink-0">
          <AlertTriangle className="w-6 h-6 text-rose-600" />
        </div>

        <h1 className="text-base font-bold text-gray-900">
          画面の表示中にエラーが発生しました
        </h1>
        <p className="text-xs text-gray-500 mt-2 leading-relaxed max-w-[260px]">
          一時的な通信エラーなどの可能性があります。下のボタンからもう一度お試しください。
        </p>

        {digest && (
          <p className="mt-3 text-[11px] font-mono text-gray-400">
            エラーコード: {digest}
          </p>
        )}

        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 w-full max-w-[240px] bg-neutral-800 hover:bg-neutral-900 active:scale-[0.99] text-white font-bold text-sm py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
        >
          <RotateCcw className="w-4 h-4" />
          もう一度試す
        </button>
      </div>
    </div>
  );
}
