// src/app/(dashboard)/_components/history/ScanCalendar.tsx
import { Panel } from "@/components/ui/Panel";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

type ScanCalendarProps = {
  year: number;
  /** 1〜12 */
  month: number;
  /** 日 → スキャン冊数 */
  counts: Record<number, number>;
};

function levelClass(count: number) {
  if (count >= 2) return "bg-[#315944] font-bold text-white shadow-sm";
  if (count === 1) return "bg-[#a8b9aa] font-semibold text-[#203b2c]";
  return "bg-[#eeeae1] text-[#756e63]";
}

export function ScanCalendar({ year, month, counts }: ScanCalendarProps) {
  const leadingBlanks = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <Panel
      compact
      className="!rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] shadow-sm"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-[#294a3a]">スキャンした日</h2>
        <span className="text-xs text-[#684a2e]">
          {year}年{month}月
        </span>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="text-[11px] font-medium text-[#684a2e]">
            {w}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={`blank-${i}`} aria-hidden />
        ))}
        {days.map((day) => {
          const count = counts[day] ?? 0;
          return (
            <span
              key={day}
              title={count > 0 ? `${month}/${day}：${count}冊` : undefined}
              className={`flex h-7 items-center justify-center rounded-[4px] text-[11px] tabular-nums transition-colors ${levelClass(count)}`}
            >
              {day}
            </span>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-[#684a2e]">
        <span>少</span>
        <span className="h-2.5 w-2.5 rounded-[2px] bg-[#eeeae1]" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-[#a8b9aa]" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-[#315944]" />
        <span>多</span>
      </div>
    </Panel>
  );
}
