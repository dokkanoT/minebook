// src/app/(dashboard)/dashboard/history/page.tsx
import { Suspense } from "react";
import { getMyCollection } from "@/features/collection/server";
import { ScanCalendar } from "../_components/history/ScanCalendar";
import { ScanHistoryExplorer } from "../_components/history/ScanHistoryExplorer";
import { PageFooter } from "../_components/layout/PageFooter";
import { PageHeader } from "../_components/layout/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { toHistoryView } from "../_data/fromCollection";

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        title="発見履歴"
        description="店頭でスキャンして保存した本の記録を確認します。"
        meta="対象：保存した本"
      />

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
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2.2fr)] gap-4">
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
        <ScanCalendar {...calendar} />
      </div>

      <ScanHistoryExplorer records={records} />
    </>
  );
}
