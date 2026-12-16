// src/app/(dashboard)/_components/history/ScanTable.tsx
import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import { BOOK_STATUS, type BookStatus } from "../bookshelf/BookTile";

export type ScanRecord = {
  id: string;
  /** "2026/10/14 10:32" 形式（日本時間） */
  scannedAt: string;
  title: string;
  /** 店名。入れていなければ "—" */
  shop: string;
  /** 店頭価格。入れていなければ null */
  price: number | null;
  /** 「お宝度 72（S）」または「未判定」 */
  result: string;
  /** 購入・保留・見送り。未選択は null */
  status: BookStatus | null;
};

const HEAD_CLASS = "px-3 py-3 text-left text-xs font-bold";

export function ScanTable({ records }: { records: ScanRecord[] }) {
  return (
    <Panel
      title="スキャン記録"
      className="min-w-0"
      action={
        <p className="max-w-44 text-right text-xs text-neutral-600">
          {records.length}件を表示 / スキャン日時の新しい順
        </p>
      }
    >
      <div
        role="region"
        aria-label="スキャン記録一覧"
        tabIndex={0}
        className="-mx-4 overflow-x-auto px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315944] sm:-mx-5 sm:px-5"
      >
        <table className="w-full min-w-[50rem] border-collapse text-sm">
          <thead className="bg-neutral-200">
            <tr>
              <th className={HEAD_CLASS}>スキャン日時</th>
              <th className={HEAD_CLASS}>書籍タイトル</th>
              <th className={HEAD_CLASS}>店舗名</th>
              <th className={HEAD_CLASS}>入力価格</th>
              <th className={HEAD_CLASS}>判定結果</th>
              <th className={HEAD_CLASS}>ステータス</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-xs text-neutral-500">
                  条件に一致するスキャン記録はありません。
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="border-b border-neutral-200">
                  <td className="px-3 py-4 text-xs tabular-nums">{r.scannedAt}</td>
                  <td className="px-3 py-4 font-bold">{r.title}</td>
                  <td className="px-3 py-4 text-xs">{r.shop}</td>
                  <td className="px-3 py-4 text-xs tabular-nums">
                    {r.price === null ? "—" : `¥${r.price.toLocaleString("ja-JP")}`}
                  </td>
                  <td className="px-3 py-4 text-xs">{r.result}</td>
                  <td className="px-3 py-4">
                    {r.status ? (
                      <Badge variant={r.status === "purchased" ? "strong" : "outline"}>
                        {BOOK_STATUS[r.status].label}
                      </Badge>
                    ) : (
                      <span className="text-xs text-neutral-500">未選択</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
