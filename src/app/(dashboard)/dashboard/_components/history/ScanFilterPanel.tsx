// src/app/(dashboard)/_components/history/ScanFilterPanel.tsx
import { RotateCcw, Search } from "lucide-react";

type ScanFilterPanelProps = {
  keyword: string;
  date: string;
  dateOptions: string[];
  onKeywordChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onReset: () => void;
};

const FIELD_CLASS =
  "h-10 w-full rounded-[5px] border border-[#dedbd0] bg-white px-3 text-sm text-[#294a3a] transition-colors placeholder:text-neutral-400 focus:border-[#315944] focus:outline-none focus:ring-2 focus:ring-[#315944]/15";

export function ScanFilterPanel({
  keyword,
  date,
  dateOptions,
  onKeywordChange,
  onDateChange,
  onReset,
}: ScanFilterPanelProps) {
  return (
    <div className="mb-4 border-b border-[#e4ddd2] pb-4">
      <h3 className="mb-3 text-sm font-semibold text-[#294a3a]">検索・絞り込み</h3>
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_11rem] lg:grid-cols-[minmax(0,1fr)_11rem_auto]">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-[#684a2e]">キーワード</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden />
            <input
              type="search"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="書籍タイトル・店舗名で検索"
              className={`${FIELD_CLASS} pl-9`}
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-[#684a2e]">日付</span>
          <select value={date} onChange={(e) => onDateChange(e.target.value)} className={FIELD_CLASS}>
            <option value="all">すべて</option>
            {dateOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[5px] border border-[#dedbd0] bg-white px-4 text-sm font-medium text-[#294a3a] transition-colors hover:border-[#315944] hover:bg-[#f6f4ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315944]/30 sm:col-span-2 sm:justify-self-end lg:col-span-1"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          条件をリセット
        </button>
      </div>
    </div>
  );
}
