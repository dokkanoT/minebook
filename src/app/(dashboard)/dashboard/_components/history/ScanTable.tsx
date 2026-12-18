// src/app/(dashboard)/_components/history/ScanTable.tsx
import type { ReactNode } from "react";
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

const HEAD_CLASS = "whitespace-nowrap px-3 py-3 text-left text-xs font-bold";

export function ScanTable({
  records,
  filters,
}: {
  records: ScanRecord[];
  filters: ReactNode;
}) {
  const emptyMessage = "条件に一致するスキャン記録はありません。";

  return (
    <Panel
      title="スキャン記録"
      className="min-w-0 !rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] shadow-sm"
      action={
        <p className="max-w-48 text-right text-xs text-[#684a2e]">
          {records.length}件を表示 / スキャン日時の新しい順
        </p>
      }
    >
      {filters}

      <div className="space-y-3 lg:hidden">
        {records.length === 0 ? (
          <p className="rounded-[5px] border border-[#e4ddd2] bg-white px-4 py-12 text-center text-xs text-[#684a2e]">
            {emptyMessage}
          </p>
        ) : (
          records.map((record) => (
            <article
              key={record.id}
              className="min-w-0 rounded-[5px] border border-[#e4ddd2] bg-white p-4 shadow-sm"
            >
              <p className="text-[11px] tabular-nums text-[#684a2e]">{record.scannedAt}</p>
              <h3 className="mt-1 break-words text-sm font-bold text-[#294a3a]">{record.title}</h3>

              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-[#e4ddd2] pt-3 text-xs">
                <div className="min-w-0">
                  <dt className="text-[11px] text-[#684a2e]">店舗名</dt>
                  <dd className="mt-1 break-words text-[#294a3a]">{record.shop}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] text-[#684a2e]">入力価格</dt>
                  <dd className="mt-1 tabular-nums text-[#294a3a]">{formatPrice(record.price)}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] text-[#684a2e]">判定結果</dt>
                  <dd className="mt-1 break-words text-[#294a3a]">{record.result}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[11px] text-[#684a2e]">ステータス</dt>
                  <dd className="mt-1">
                    <ScanStatus status={record.status} />
                  </dd>
                </div>
              </dl>
            </article>
          ))
        )}
      </div>

      <div
        role="region"
        aria-label="スキャン記録一覧"
        className="hidden rounded-[5px] border border-[#e4ddd2] lg:block"
      >
        <table className="w-full table-fixed border-collapse text-sm text-[#294a3a]">
          <colgroup>
            <col className="w-36" />
            <col />
            <col className="w-28" />
            <col className="w-24" />
            <col className="w-36" />
            <col className="w-28" />
          </colgroup>
          <thead className="bg-[#f6f4ef] text-[#294a3a]">
            <tr>
              <th scope="col" className={HEAD_CLASS}>スキャン日時</th>
              <th scope="col" className={HEAD_CLASS}>書籍タイトル</th>
              <th scope="col" className={HEAD_CLASS}>店舗名</th>
              <th scope="col" className={HEAD_CLASS}>入力価格</th>
              <th scope="col" className={HEAD_CLASS}>判定結果</th>
              <th scope="col" className={HEAD_CLASS}>ステータス</th>
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-12 text-center text-xs text-[#684a2e]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="border-b border-[#e4ddd2] transition-colors last:border-b-0 hover:bg-[#f6f4ef]/60">
                  <td className="whitespace-nowrap px-3 py-4 text-xs tabular-nums text-[#684a2e]">{record.scannedAt}</td>
                  <td className="break-words px-3 py-4 font-bold text-[#294a3a]">{record.title}</td>
                  <td className="break-words px-3 py-4 text-xs">{record.shop}</td>
                  <td className="whitespace-nowrap px-3 py-4 text-xs tabular-nums">{formatPrice(record.price)}</td>
                  <td className="break-words px-3 py-4 text-xs">{record.result}</td>
                  <td className="px-3 py-4">
                    <ScanStatus status={record.status} />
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

function ScanStatus({ status }: { status: BookStatus | null }) {
  if (!status) return <span className="text-xs text-neutral-500">未選択</span>;

  return (
    <Badge variant={status === "purchased" ? "strong" : "outline"}>
      {BOOK_STATUS[status].label}
    </Badge>
  );
}

function formatPrice(price: number | null) {
  return price === null ? "—" : `¥${price.toLocaleString("ja-JP")}`;
}
