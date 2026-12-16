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
    <>
      <Suspense
        fallback={<p className="py-12 text-center text-xs text-neutral-500">読み込み中...</p>}
      >
        <MyHistory />
      </Suspense>

      <PageFooter>
        読み取っただけで、店頭価格もステータスも入れていない本は保存されないため、ここには表示されません。
      </PageFooter>
    </>
  );
}

// ログインユーザーの保存した本（スキャンが新しい順）
async function MyHistory() {
  const items = await getMyCollection();
  const { records, stats, calendar } = toHistoryView(items, new Date());

  return (
    <>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(16rem,0.9fr)_minmax(0,2.1fr)]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <StatCard
            label="今月のスキャン"
            value={String(stats.monthTotal)}
            unit="冊"
            note={`全期間 ${stats.allTotal}冊`}
          />
          <StatCard
            label="訪れた古書店"
            value={String(stats.shopCount)}
            unit="店"
            note={stats.topShop ? `最多：${stats.topShop}` : "店名はまだ入力されていません"}
          />
        </div>
        <ScanCalendar {...calendar} />
      </div>

      <ScanHistoryExplorer records={records} />
    </>
  );
}
