const SCANNED_PLACEHOLDER_COUNT = 2;

/**
 * スキャン画面（/scan）の読み込み中に表示するスケルトンスクリーン
 */
export function ScanSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="スキャン画面を読み込み中"
      className="w-full flex-1 flex flex-col justify-between bg-white text-gray-900 min-h-0 overflow-hidden"
    >
      <span className="sr-only">読み込み中...</span>

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* ヘッダー枠組み */}
        <header className="px-4 py-3.5 border-b border-gray-200 flex items-center justify-center bg-white shrink-0">
          <h1 className="text-base font-bold text-gray-900 tracking-tight">
            ISBNスキャン
          </h1>
        </header>

        <div className="px-4 pt-3 pb-3 flex-1 flex flex-col min-h-0">
          {/* ガイド見出し */}
          <div className="text-center mb-2 shrink-0">
            <h2 className="text-sm font-bold text-gray-900">
              裏表紙のバーコードを枠に合わせてください
            </h2>
            <p className="text-[11px] text-amber-800 font-semibold mt-1 bg-amber-50 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-200">
              <span>※ 2段あるうちの</span>
              <span className="underline decoration-amber-500 underline-offset-2 font-black">
                上段（978〜）
              </span>
              <span>を読み取ります</span>
            </p>
          </div>

          {/* カメラプレビュー枠 */}
          <div
            aria-hidden="true"
            className="w-full bg-gray-200 border border-gray-300 rounded-xl p-2 shadow-inner shrink-0"
          >
            <div className="w-full h-36 rounded-lg bg-gray-300 animate-pulse" />
            <div className="h-3 w-48 mx-auto mt-1.5 rounded bg-gray-300/80 animate-pulse" />
          </div>

          {/* ISBN手入力トグル枠 */}
          <div aria-hidden="true" className="mt-2 shrink-0 flex justify-center">
            <div className="h-7 w-60 rounded-lg bg-gray-100 animate-pulse" />
          </div>

          {/* 読取済みリスト枠組み */}
          <div className="mt-3 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-1.5 shrink-0">
              <h3 className="font-bold text-sm text-gray-900">
                読取済みリスト
              </h3>
              <span
                aria-hidden="true"
                className="h-3 w-20 rounded bg-gray-200 animate-pulse"
              />
            </div>

            <div aria-hidden="true" className="space-y-2 py-0.5 overflow-hidden">
              {Array.from({ length: SCANNED_PLACEHOLDER_COUNT }, (_, index) => (
                <div
                  key={index}
                  className="w-full border border-gray-200 rounded-lg p-2.5 bg-gray-50/50 flex items-center gap-3 shadow-xs"
                >
                  <div className="w-9 h-11 rounded bg-gray-200 animate-pulse shrink-0" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="h-3.5 w-3/4 rounded bg-gray-200 animate-pulse" />
                    <div className="h-2.5 w-1/3 rounded bg-gray-200/80 animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
