// src/app/(dashboard)/dashboard/history/page.tsx
import { Suspense } from "react";
import { getMyCollection } from "@/features/collection/server";
import { ScanCalendar } from "../_components/history/ScanCalendar";
import { ScanHistoryExplorer } from "../_components/history/ScanHistoryExplorer";
import { PageFooter } from "../_components/layout/PageFooter";
import { StatCard } from "@/components/common/StatCard";
import { toHistoryView } from "../_data/fromCollection";

export default function HistoryPage() {
  return (
    <div className="relative isolate -mx-4 -my-5 min-h-[calc(100dvh-5rem)] bg-[#f6f4ef] px-4 py-5 sm:-mx-6 sm:-my-7 sm:px-6 sm:py-7 lg:-mx-8 lg:px-8">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 bg-[#f6f4ef]"
      />
      <div className="relative z-10">
        <Suspense
          fallback={
            <p className="rounded-[5px] border border-[#e4ddd2] bg-[#fffdfa] py-12 text-center text-xs text-[#294a3a] shadow-sm">
              読み込み中...
            </p>
          }
        >
          <MyHistory />
        </Suspense>

        <PageFooter>
          読み取っただけで、店頭価格もステータスも入れていない本は保存されないため、ここには表示されません。
        </PageFooter>
      </div>
    </div>
  );
}

// ログインユーザーの保存した本（スキャンが新しい順）
async function MyHistory() {
  const items = await getMyCollection();
  const { records, stats, calendar } = toHistoryView(items, new Date());

  return (
    <>
      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(16rem,0.72fr)_minmax(0,1.28fr)]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <StatCard
            label="今月のスキャン"
            value={String(stats.monthTotal)}
            unit="冊"
            note={`全期間 ${stats.allTotal}冊`}
            className="!rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] shadow-sm"
          />
          <StatCard
            label="訪れた古書店"
            value={String(stats.shopCount)}
            unit="店"
            note={stats.topShop ? `最多：${stats.topShop}` : "店名はまだ入力されていません"}
            className="!rounded-[5px] !border-[#e4ddd2] !bg-[#fffdfa] shadow-sm"
          />
        </div>
        <ScanCalendar {...calendar} />
      </div>

      <div className="mt-5">
        <ScanHistoryExplorer records={records} />
      </div>
    </>
  );
}
