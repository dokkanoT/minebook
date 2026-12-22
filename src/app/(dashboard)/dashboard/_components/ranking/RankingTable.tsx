// src/app/(dashboard)/_components/ranking/RankingTable.tsx
import { Panel } from "@/components/ui/Panel";
import type { Rank } from "@/features/treasure/score";

export type RankingRow = {
  id: string;
  rank: number;
  title: string;
  author: string;
  coverUrl: string | null;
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
      className="!rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] min-w-0 shadow-sm"
      action={
        <p className="max-w-36 text-right text-xs text-[#684a2e]">
          お宝度が出ている{totalCount}冊の上位{rows.length}冊
        </p>
      }
    >
      <div
        role="region"
        aria-label="お宝度ランキング一覧"
        tabIndex={0}
        className="overflow-x-auto rounded-[5px] border border-[#e4ddd2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315944]"
      >
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead className="bg-[#f6f4ef] text-[#294a3a]">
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
                <td colSpan={5} className="px-3 py-10 text-center text-xs text-neutral-600">
                  ランキングに表示できる本がありません。スマホで店頭価格を入れると、お宝度が出てここに並びます。
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-[#e4ddd2] transition-colors last:border-b-0 hover:bg-[#f6f4ef]/60">
                  <td className="px-3 py-5">
                    <span
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-[5px] px-2 text-lg font-bold tabular-nums ${
                        row.rank === 1
                          ? "bg-[#315944] text-white"
                          : "border border-[#dedbd0] bg-white text-[#684a2e]"
                      }`}
                    >
                      {row.rank}
                    </span>
                  </td>
                  <td className="px-3 py-5">
                    <RankingBookCover title={row.title} coverUrl={row.coverUrl} />
                  </td>
                  <td className="px-3 py-5">
                    <p className="font-bold text-[#294a3a]">{row.title}</p>
                    <p className="mt-1 text-xs text-neutral-600">{row.author}</p>
                  </td>
                  <td className="px-3 py-5 text-xs text-neutral-700">{row.category}</td>
                  <td className="px-3 py-5">
                    <p className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold leading-none tabular-nums text-[#294a3a]">{row.score}</span>
                      <span className="text-sm font-bold text-[#684a2e]">{row.grade}</span>
                    </p>
                    <div
                      role="progressbar"
                      aria-label={`${row.title}のお宝度`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={row.score}
                      className="mt-2 h-1 w-28 overflow-hidden rounded-full bg-[#e4ddd2]"
                    >
                      <div
                        className="h-full rounded-full bg-[#315944]"
                        style={{ width: `${Math.min(100, Math.max(0, row.score))}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[#684a2e]">
        上位{rows.length}冊を表示 / 店頭価格を入れていない本は含めません。
      </p>
    </Panel>
  );
}

function RankingBookCover({ title, coverUrl }: { title: string; coverUrl: string | null }) {
  const source = coverUrl?.trim();
  if (!source) {
    return (
      <div
        role="img"
        aria-label={`${title}の書影はありません`}
        className="flex h-14 w-10 items-center justify-center rounded-[2px] border border-[#dedbd0] bg-[#f6f4ef] text-[9px] text-[#684a2e]"
      >
        書影なし
      </div>
    );
  }

  return (
    <div className="h-14 w-10 overflow-hidden rounded-[2px] border border-[#dedbd0] bg-[#f6f4ef] shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element -- Remote cover hosts come from stored API data and are intentionally not proxied. */}
      <img
        src={source}
        alt={`${title}の書影`}
        width={40}
        height={56}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </div>
  );
}
