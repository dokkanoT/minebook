// src/app/(dashboard)/dashboard/page.tsx
import { Suspense } from "react";
import { getCategories } from "@/features/books/server";
import { getMyCollection } from "@/features/collection/server";
import { AverageScorePanel } from "./_components/dashboard/AverageScorePanel";
import { CategoryDistributionPanel } from "./_components/dashboard/CategoryDistributionPanel";
import { MiniBarChart } from "./_components/dashboard/MiniBarChart";
import { MiniDonut } from "./_components/dashboard/MiniDonut";
import { RecentBooksPanel } from "./_components/dashboard/RecentBooksPanel";
import { PageFooter } from "./_components/layout/PageFooter";
import { PageHeader } from "./_components/layout/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Badge } from "@/components/ui/Badge";
import { toDashboardView } from "./_data/fromCollection";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="ダッシュボード"
        description="保存した本を整理し、次に確認したい内容へ進むための入口です。"
        meta="集計対象：保存した本"
      />

      <Suspense
        fallback={<p className="py-12 text-center text-xs text-neutral-500">読み込み中...</p>}
      >
        <MyDashboard />
      </Suspense>

      <PageFooter>
        お宝度は表示するたびに計算しています。店頭価格を入れていない本は、お宝度の集計に含めません。
      </PageFooter>
    </>
  );
}

// ログインユーザーの保存した本の集計
async function MyDashboard() {
  const [items, categoryList] = await Promise.all([getMyCollection(), getCategories()]);
  const { stats, score, categories, categoryAverages, recentBooks } = toDashboardView(
    items,
    categoryList,
    new Date(),
  );

  return (
    <>
      <h2 className="mb-3 text-base font-bold">ユーザー統計</h2>
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="登録冊数"
          value={String(stats.total)}
          unit="冊"
          badge={<Badge variant="muted">今月 +{stats.monthlyCounts.at(-1)}</Badge>}
          aside={
            <MiniBarChart
              values={stats.monthlyCounts}
              highlight="last"
              label={`直近6か月の保存冊数（古い月から）：${stats.monthlyCounts.join("、")}`}
            />
          }
          note="直近6か月の推移"
        />
        <StatCard
          label="平均お宝度"
          value={score ? score.average.toFixed(1) : "—"}
          unit={score ? "/ 100" : undefined}
          aside={
            score && (
              <MiniBarChart
                values={score.buckets}
                label={`お宝度の分布（低いほうから20点きざみの冊数）：${score.buckets.join("、")}`}
              />
            )
          }
          note={
            score
              ? `最高 ${score.max} / 最低 ${score.min}（${score.scoredCount}冊で計算）`
              : "店頭価格を入れると計算されます"
          }
        />
        <StatCard
          label="カテゴリ数"
          value={String(stats.categoryCount)}
          unit="種類"
          aside={
            categories.length > 0 && (
              <MiniDonut values={categories.map((c) => c.count)} label="カテゴリの内訳" />
            )
          }
          note={
            stats.uncategorizedCount > 0
              ? `ほかに未分類 ${stats.uncategorizedCount}冊`
              : "カテゴリ別の内訳を下に表示"
          }
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <CategoryDistributionPanel items={categories} />
        <AverageScorePanel rows={categoryAverages} overall={score?.average ?? null} />
      </div>

      <div className="mt-4">
        <RecentBooksPanel books={recentBooks} />
      </div>
    </>
  );
}
