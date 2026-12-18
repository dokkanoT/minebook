import { BookOpen } from 'lucide-react';

const SKELETON_ROWS = [
  { titleWidth: 'w-3/4', authorWidth: 'w-1/2' },
  { titleWidth: 'w-2/3', authorWidth: 'w-2/5' },
  { titleWidth: 'w-4/5', authorWidth: 'w-1/2' },
] as const;

/**
 * ホーム画面（/home）の読み込み中に表示するスケルトンスクリーン
 */
export function HomeSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="ホーム画面を読み込み中"
      className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white"
    >
      <span className="sr-only">読み込み中...</span>

      {/* ヘッダー枠組み */}
      <header className="px-5 py-4 border-b border-gray-200 flex items-center gap-2.5 bg-white shrink-0">
        <BookOpen className="w-6 h-6 stroke-[2.2]" />
        <h1 className="text-xl font-bold tracking-tight">MineBook</h1>
        <div
          aria-hidden="true"
          className="ml-auto h-4 w-20 rounded bg-gray-200 animate-pulse"
        />
      </header>

      <div className="p-5 flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* キャッチコピー */}
        <section className="mt-1 shrink-0">
          <h2 className="text-2xl font-bold leading-snug">
            気になる一冊を、
            <br />
            あなたの本棚へ。
          </h2>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            裏表紙のISBNをスキャンして、
            <br />
            店頭での発見を残しましょう。
          </p>
        </section>

        <hr className="my-5 border-gray-200 shrink-0" />

        {/* 最近保存した本リスト（枠組み＋パルス表示） */}
        <section className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="font-bold text-base">最近保存した本</h3>
            <span
              aria-hidden="true"
              className="h-3 w-14 rounded bg-gray-200 animate-pulse"
            />
          </div>

          <div aria-hidden="true" className="space-y-2.5 overflow-hidden">
            {SKELETON_ROWS.map((row, index) => (
              <div
                key={index}
                className="w-full border border-gray-200 rounded-xl p-3 bg-gray-50/60 flex items-center gap-3.5 shadow-sm"
              >
                <div className="w-12 h-16 rounded bg-gray-200 animate-pulse shrink-0" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div
                    className={`h-3.5 ${row.titleWidth} rounded bg-gray-200 animate-pulse`}
                  />
                  <div
                    className={`h-3 ${row.authorWidth} rounded bg-gray-200/80 animate-pulse`}
                  />
                  <div className="flex items-center gap-2 pt-0.5">
                    <div className="h-3 w-20 rounded bg-gray-200/70 animate-pulse" />
                    <div className="h-4 w-12 rounded-full bg-gray-200/70 animate-pulse" />
                  </div>
                </div>
                <div className="w-5 h-5 rounded bg-gray-200/70 animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        </section>

        {/* スキャン開始ボタン領域のプレースホルダー */}
        <div aria-hidden="true" className="pt-6 pb-2 mt-auto shrink-0">
          <div className="h-3 w-36 mx-auto mb-2.5 rounded bg-gray-200 animate-pulse" />
          <div className="w-full h-[52px] rounded-xl bg-gray-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
