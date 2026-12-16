// src/app/(dashboard)/_components/ranking/RankingTable.tsx
import { BarTrack } from "@/components/ui/BarTrack";
import { BookThumb } from "@/components/ui/BookThumb";
import { Panel } from "@/components/ui/Panel";
import type { Rank } from "@/features/treasure/score";

export type RankingRow = {
  id: string;
  rank: number;
  title: string;
  author: string;
  category: string;
  /** お宝度（0〜100） */
  score: number;
  /** お宝度のランク（S〜D） */
  grade: Rank;
};

type RankingTableProps = {
  rows: RankingRow[];
  /** お宝度が出ている（店頭価格を入れた）本の冊数 */
  totalCount: number;
};

const HEAD_CLASS = "px-3 py-3 text-left text-xs font-bold";

export function RankingTable({ rows, totalCount }: RankingTableProps) {
  return (
    <Panel
      title="お宝度ランキング"
      className="min-w-0"
      action={
        <p className="max-w-36 text-right text-xs text-neutral-600">
          お宝度が出ている{totalCount}冊の上位{rows.length}冊
        </p>
      }
    >
      <div
        role="region"
        aria-label="お宝度ランキング一覧"
        tabIndex={0}
        className="-mx-4 overflow-x-auto px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315944] sm:-mx-5 sm:px-5"
      >
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead className="bg-neutral-200">
            <tr>
              <th scope="col" className={`${HEAD_CLASS} w-20`}>順位</th>
              <th scope="col" className={`${HEAD_CLASS} w-24`}>書影</th>
              <th scope="col" className={HEAD_CLASS}>書籍 / 著者</th>
              <th scope="col" className={`${HEAD_CLASS} w-40`}>カテゴリ</th>
              <th scope="col" className={`${HEAD_CLASS} w-56`}>お宝度</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-10 text-center text-xs text-neutral-500">
                  ランキングに表示できる本がありません。スマホで店頭価格を入れると、お宝度が出てここに並びます。
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-neutral-200">
                  <td className="px-3 py-5 text-xl font-bold tabular-nums">{row.rank}</td>
                  <td className="px-3 py-5">
                    <BookThumb />
                  </td>
                  <td className="px-3 py-5">
                    <p className="font-bold">{row.title}</p>
                    <p className="mt-1 text-xs text-neutral-600">{row.author}</p>
                  </td>
                  <td className="px-3 py-5 text-xs text-neutral-700">{row.category}</td>
                  <td className="px-3 py-5">
                    <p className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold leading-none tabular-nums">{row.score}</span>
                      <span className="text-sm font-bold">{row.grade}</span>
                    </p>
                    <div className="mt-2 w-28">
                      <BarTrack percent={row.score} label={`${row.title}のお宝度`} className="h-1" />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-neutral-600">
        上位{rows.length}冊を表示 / 店頭価格を入れていない本は含めません。
      </p>
    </Panel>
  );
}
